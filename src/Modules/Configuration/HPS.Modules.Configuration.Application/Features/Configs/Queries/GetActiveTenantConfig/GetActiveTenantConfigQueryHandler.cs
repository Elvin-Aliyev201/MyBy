using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Configs.Queries.GetActiveTenantConfig;

public sealed class GetActiveTenantConfigQueryHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    IStoreConfigVersionRepository storeConfigVersionRepository,
    ICurrentUserContext currentUserContext)
    : IQueryHandler<GetActiveTenantConfigQuery, StoreConfigVersionResponse>
{
    public async Task<Result<StoreConfigVersionResponse>> HandleAsync(
        GetActiveTenantConfigQuery query,
        CancellationToken cancellationToken)
    {
        var tenantResult = await TenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantRepository,
            tenantAccessService,
            currentUserContext,
            query.TenantId,
            TenantPermissions.StudioRead,
            trackChanges: false,
            cancellationToken);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var published = await storeConfigVersionRepository.GetPublishedAsNoTrackingByTenantAsync(
            query.TenantId,
            cancellationToken);
        if (published is null)
        {
            return ConfigurationErrors.NoActiveConfigPublished;
        }

        return published.ToStoreConfigVersionResponse();
    }
}
