using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Enums;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.DeleteDraftConfig;

public sealed class DeleteDraftConfigCommandHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    IStoreConfigVersionRepository storeConfigVersionRepository,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext,
    ICacheService cacheService)
    : ICommandHandler<DeleteDraftConfigCommand>
{
    public async Task<Result> HandleAsync(
        DeleteDraftConfigCommand command,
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

        var tenant = tenantResult.Value;

        var target = await storeConfigVersionRepository.GetByTenantAndVersionIdAsync(
            command.TenantId,
            command.VersionId,
            cancellationToken);
        if (target is null)
        {
            return ConfigurationErrors.ConfigVersionNotFound;
        }

        if (target.Status != ConfigVersionStatus.Draft || tenant.ActiveConfigVersionId == target.Id)
        {
            return ConfigurationErrors.ConfigVersionNotDeletable;
        }

        storeConfigVersionRepository.Remove(target);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        await cacheService.RemoveAsync(
            CacheKeys.StoreConfigBySlug(tenant.NormalizedSlug),
            cancellationToken);

        return Result.Success();
    }
}
