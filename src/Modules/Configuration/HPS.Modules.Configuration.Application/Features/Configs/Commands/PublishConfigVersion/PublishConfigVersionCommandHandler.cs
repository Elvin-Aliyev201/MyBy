using System.Text.Json;
using System.Text.Json.Serialization;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Data;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Application.Features.Configs.Common;
using HPS.Modules.Configuration.Application.Validation;
using HPS.Modules.Configuration.Domain.Enums;
using HPS.Modules.Configuration.Domain.Errors;
using HPS.Modules.Configuration.Domain.Models;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.PublishConfigVersion;

public sealed class PublishConfigVersionCommandHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    IStoreConfigVersionRepository storeConfigVersionRepository,
    ILayoutSlotRepository layoutSlotRepository,
    IStoreConfigSerializer storeConfigSerializer,
    IStoreConfigValidator storeConfigValidator,
    ICatalogAttributeSyncService catalogAttributeSyncService,
    ITenantAuditLogger auditLogger,
    IConfigurationUnitOfWork unitOfWork,
    ISharedTransactionCoordinator sharedTransactionCoordinator,
    ICurrentUserContext currentUserContext,
    IDateTimeProvider dateTimeProvider,
    ICacheService cacheService)
    : ICommandHandler<PublishConfigVersionCommand, StoreConfigVersionResponse>
{
    private const string AuditActionPublished = "config.published";
    private const string AuditEntityConfigVersion = "StoreConfigVersion";

    private static readonly JsonSerializerOptions SyncJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = false,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public async Task<Result<StoreConfigVersionResponse>> HandleAsync(
        PublishConfigVersionCommand command,
        CancellationToken cancellationToken)
    {
        var tenantResult = await TenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantRepository,
            tenantAccessService,
            currentUserContext,
            command.TenantId,
            TenantPermissions.StudioManage,
            trackChanges: true,
            cancellationToken);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var tenant = tenantResult.Value;

        var target = await storeConfigVersionRepository.GetByTenantAndVersionIdAsync(
            command.TenantId,
            command.VersionId,
            cancellationToken);
        if (target is null)
        {
            return ConfigurationErrors.ConfigVersionNotFound;
        }

        if (!target.IsEditable)
        {
            return ConfigurationErrors.ConfigVersionNotValidated;
        }

        var validationResult = await ConfigVersionValidationHelper.ValidateAndMarkAsync(
            tenant.Id,
            target,
            storeConfigSerializer,
            storeConfigValidator,
            layoutSlotRepository,
            unitOfWork,
            saveOnSuccess: false,
            cancellationToken);
        if (validationResult.IsFailure)
        {
            return Result.Failure<StoreConfigVersionResponse>(validationResult.Errors);
        }

        var deserializeResult = storeConfigSerializer.Deserialize(target.ConfigJson);
        if (deserializeResult.IsFailure)
        {
            return deserializeResult.Error;
        }

        var syncItems = MapCatalogAttributes(deserializeResult.Value.Attributes);
        var safeSyncResult = await catalogAttributeSyncService.ValidateSafeSyncAsync(
            tenant.Id,
            syncItems,
            cancellationToken);
        if (safeSyncResult.IsFailure)
        {
            return safeSyncResult.Error;
        }

        await using var transaction = await sharedTransactionCoordinator.BeginTransactionAsync(cancellationToken);

        var currentPublished = await storeConfigVersionRepository.GetPublishedByTenantAsync(
            command.TenantId,
            cancellationToken);
        if (currentPublished is not null && currentPublished.Id != target.Id)
        {
            currentPublished.Archive();
            var archiveSave = await unitOfWork.SaveChangesSafeAsync(cancellationToken);
            if (!archiveSave.IsSucceeded)
            {
                await transaction.RollbackAsync(CancellationToken.None);
                return ConfigurationErrors.ConfigPublishConflict;
            }
        }

        var publishResult = target.Publish(dateTimeProvider.UtcNow);
        if (publishResult.IsFailure)
        {
            await transaction.RollbackAsync(CancellationToken.None);
            return publishResult.Error;
        }

        tenant.ActivateConfigVersion(target.Id);
        var publishSave = await unitOfWork.SaveChangesSafeAsync(cancellationToken);
        if (!publishSave.IsSucceeded)
        {
            await transaction.RollbackAsync(CancellationToken.None);
            return ConfigurationErrors.ConfigPublishConflict;
        }

        await catalogAttributeSyncService.SyncAttributesAsync(
            tenant.Id,
            syncItems,
            cancellationToken);

        await transaction.CommitAsync(cancellationToken);

        await cacheService.RemoveAsync(
            CacheKeys.StoreConfigBySlug(tenant.NormalizedSlug),
            cancellationToken);

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                tenant.Id,
                actorUserId,
                AuditActionPublished,
                AuditEntityConfigVersion,
                target.Id.ToString(),
                $"v{target.VersionNumber}",
                cancellationToken);
        }

        return target.ToStoreConfigVersionResponse();
    }

    internal static IReadOnlyList<CatalogAttributeSyncItem> MapCatalogAttributes(
        IReadOnlyList<AttributeDefinitionConfig>? attributes)
    {
        if (attributes is null || attributes.Count == 0)
        {
            return [];
        }

        var items = new List<CatalogAttributeSyncItem>(attributes.Count);
        foreach (var attribute in attributes)
        {
            var optionsJson = SerializeOptions(attribute);
            var rangeBoundsJson = SerializeRangeBounds(attribute);
            var categoryScopeJson = SerializeCategoryScope(attribute.CategoryScope);

            items.Add(new CatalogAttributeSyncItem(
                attribute.Key.Trim(),
                attribute.DisplayName.Trim(),
                attribute.DataType.Trim(),
                string.IsNullOrWhiteSpace(attribute.Unit) ? null : attribute.Unit.Trim(),
                optionsJson,
                rangeBoundsJson,
                categoryScopeJson,
                attribute.Filterable,
                attribute.Searchable,
                attribute.Required));
        }

        return items;
    }

    private static string? SerializeOptions(AttributeDefinitionConfig attribute)
    {
        if (attribute.DataType is not (StoreConfigValidationRules.DataTypeSelect or StoreConfigValidationRules.DataTypeMultiSelect) ||
            attribute.Options is null ||
            attribute.Options.Count == 0)
        {
            return null;
        }

        var normalizedOptions = attribute.Options
            .Select(o => new AttributeOptionConfig
            {
                Value = o.Value.Trim(),
                Label = o.Label.Trim(),
                Meta = o.Meta
            })
            .ToArray();

        return JsonSerializer.Serialize(normalizedOptions, SyncJsonOptions);
    }

    private static string? SerializeRangeBounds(AttributeDefinitionConfig attribute)
    {
        if (!string.Equals(attribute.DataType, StoreConfigValidationRules.DataTypeRange, StringComparison.Ordinal) ||
            attribute.RangeBounds is null)
        {
            return null;
        }

        return JsonSerializer.Serialize(attribute.RangeBounds, SyncJsonOptions);
    }

    private static string? SerializeCategoryScope(IReadOnlyList<string>? categoryScope)
    {
        if (categoryScope is null || categoryScope.Count == 0)
        {
            return null;
        }

        var normalized = categoryScope
            .Where(slug => !string.IsNullOrWhiteSpace(slug))
            .Select(slug => slug.Trim().ToLowerInvariant())
            .Distinct(StringComparer.Ordinal)
            .ToArray();

        return normalized.Length == 0 ? null : JsonSerializer.Serialize(normalized, SyncJsonOptions);
    }
}
