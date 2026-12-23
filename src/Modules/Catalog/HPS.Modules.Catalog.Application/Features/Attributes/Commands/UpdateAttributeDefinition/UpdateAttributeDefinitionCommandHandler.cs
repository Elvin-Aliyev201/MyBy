using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Attributes.Common;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Enums;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Attributes.Commands.UpdateAttributeDefinition;

public sealed class UpdateAttributeDefinitionCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductAttributeDefinitionRepository attributeDefinitionRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<UpdateAttributeDefinitionCommand, AttributeDefinitionResponse>
{
    public async Task<Result<AttributeDefinitionResponse>> HandleAsync(
        UpdateAttributeDefinitionCommand command,
        CancellationToken cancellationToken)
    {
        var tenantResult = await CatalogTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            command.TenantId,
            cancellationToken,
            TenantPermissions.CatalogManage);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var definition = await attributeDefinitionRepository.GetByIdAsync(
            command.AttributeDefinitionId,
            cancellationToken);
        if (definition is null || definition.TenantId != command.TenantId)
        {
            return CatalogErrors.AttributeNotFound;
        }

        if (command.DataType != definition.DataType)
        {
            var inUse = await attributeDefinitionRepository.HasProductValuesAsync(
                command.TenantId,
                definition.Id,
                cancellationToken);
            if (inUse)
            {
                return CatalogErrors.AttributeInUseCannotModifyType;
            }
        }

        if (command.DataType is CatalogAttributeDataType.Select or CatalogAttributeDataType.MultiSelect)
        {
            var allowedOptions = (command.Options ?? [])
                .Where(o => o is not null && !string.IsNullOrWhiteSpace(o.Value))
                .Select(o => o.Value.Trim())
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            if (await attributeDefinitionRepository.HasValuesOutsideOptionsAsync(
                command.TenantId,
                definition.Id,
                command.DataType,
                allowedOptions,
                cancellationToken))
            {
                return CatalogErrors.AttributeOptionInUseCannotDelete;
            }
        }
        else if (command.DataType == CatalogAttributeDataType.Range && command.RangeBounds is not null)
        {
            if (await attributeDefinitionRepository.HasValuesOutsideRangeAsync(
                command.TenantId,
                definition.Id,
                command.RangeBounds.Min,
                command.RangeBounds.Max,
                cancellationToken))
            {
                return CatalogErrors.AttributeRangeBoundsExcludeExistingValues;
            }
        }

        var (optionsJson, rangeBoundsJson, categoryScopeJson) = AttributeDefinitionHelper.SerializeMetadata(
            command.DataType,
            command.Options,
            command.RangeBounds,
            command.CategoryScope);

        definition.Update(
            command.DisplayName,
            command.DataType,
            command.Unit,
            optionsJson,
            rangeBoundsJson,
            categoryScopeJson,
            command.IsFilterable,
            command.IsSearchable,
            command.IsRequired);

        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        return definition.ToAttributeDefinitionResponse();
    }
}
