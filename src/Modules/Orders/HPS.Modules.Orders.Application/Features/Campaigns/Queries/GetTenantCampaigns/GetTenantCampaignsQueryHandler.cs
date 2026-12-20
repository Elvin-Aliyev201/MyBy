using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Campaigns.Queries.GetTenantCampaigns;

public sealed class GetTenantCampaignsQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICampaignRepository campaignRepository,
    IDateTimeProvider dateTimeProvider)
    : IQueryHandler<GetTenantCampaignsQuery, IReadOnlyList<CampaignResponse>>
{
    public async Task<Result<IReadOnlyList<CampaignResponse>>> HandleAsync(
        GetTenantCampaignsQuery query,
        CancellationToken cancellationToken)
    {
        var authResult = await OrdersTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            query.TenantId,
            cancellationToken,
            TenantPermissions.OrdersRead);

        if (authResult.IsFailure)
        {
            return authResult.Error;
        }

        var utcNow = dateTimeProvider.UtcNow;
        var campaigns = await campaignRepository.GetByTenantAsNoTrackingAsync(
            query.TenantId,
            cancellationToken);

        IReadOnlyList<CampaignResponse> response = campaigns
            .Select(c => c.ToCampaignResponse(utcNow))
            .ToList();

        return Result.Success(response);
    }
}
