using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;

namespace HPS.Modules.Configuration.Application.Features.Configs.Queries.GetTenantConfigVersions;

public sealed class GetTenantConfigVersionsQueryHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    IStoreConfigVersionRepository storeConfigVersionRepository,
    ICurrentUserContext currentUserContext)
    : IQueryHandler<GetTenantConfigVersionsQuery, IReadOnlyList<StoreConfigVersionResponse>>
{
    public async Task<Result<IReadOnlyList<StoreConfigVersionResponse>>> HandleAsync(
        GetTenantConfigVersionsQuery query,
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

        var versions = await storeConfigVersionRepository.GetHistoryAsNoTrackingByTenantAsync(
            query.TenantId,
            cancellationToken);

        IReadOnlyList<StoreConfigVersionResponse> response = versions
            .Select(v => v.ToStoreConfigVersionResponse())
            .ToList();

        return Result.Success(response);
    }
}
