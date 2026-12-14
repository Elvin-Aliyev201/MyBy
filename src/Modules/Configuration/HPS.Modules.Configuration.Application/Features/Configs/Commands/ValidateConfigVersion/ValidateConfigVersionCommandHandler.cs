using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Application.Features.Configs.Commands.PublishConfigVersion;
using HPS.Modules.Configuration.Application.Features.Configs.Common;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.ValidateConfigVersion;

public sealed class ValidateConfigVersionCommandHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    IStoreConfigVersionRepository storeConfigVersionRepository,
    ILayoutSlotRepository layoutSlotRepository,
    IStoreConfigSerializer storeConfigSerializer,
    IStoreConfigValidator storeConfigValidator,
    ICatalogAttributeSyncService catalogAttributeSyncService,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext)
    : ICommandHandler<ValidateConfigVersionCommand, StoreConfigVersionResponse>
{
    public async Task<Result<StoreConfigVersionResponse>> HandleAsync(
        ValidateConfigVersionCommand command,
        CancellationToken cancellationToken)
    {
        var tenantResult = await TenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantRepository,
            tenantAccessService,
            currentUserContext,
            command.TenantId,
            TenantPermissions.StudioManage,
            trackChanges: false,
            cancellationToken);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var version = await storeConfigVersionRepository.GetByTenantAndVersionIdAsync(
            command.TenantId,
            command.VersionId,
            cancellationToken);
        if (version is null)
        {
            return ConfigurationErrors.ConfigVersionNotFound;
        }

        var validationResult = await ConfigVersionValidationHelper.ValidateAndMarkAsync(
            tenantResult.Value.Id,
            version,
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

        var deserializeResult = storeConfigSerializer.Deserialize(version.ConfigJson);
        if (deserializeResult.IsSuccess)
        {
            var syncItems = PublishConfigVersionCommandHandler.MapCatalogAttributes(deserializeResult.Value.Attributes);
            var safeSyncResult = await catalogAttributeSyncService.ValidateSafeSyncAsync(
                tenantResult.Value.Id,
                syncItems,
                cancellationToken);

            if (safeSyncResult.IsFailure)
            {
                var markInvalidResult = version.MarkInvalid(storeConfigSerializer.SerializeErrors(safeSyncResult.Errors));
                if (markInvalidResult.IsFailure)
                {
                    return markInvalidResult.Error;
                }

                await unitOfWork.SaveChangesAsync(cancellationToken);
                return Result.Failure<StoreConfigVersionResponse>(safeSyncResult.Errors);
            }
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return validationResult.Value.ToStoreConfigVersionResponse();
    }
}
