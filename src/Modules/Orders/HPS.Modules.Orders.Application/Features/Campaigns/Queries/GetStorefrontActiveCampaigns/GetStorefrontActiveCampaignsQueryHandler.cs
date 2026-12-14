using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Campaigns.Queries.GetStorefrontActiveCampaigns;

public sealed class GetStorefrontActiveCampaignsQueryHandler(
    ITenantLookupService tenantLookupService,
    ICampaignRepository campaignRepository,
    IDateTimeProvider dateTimeProvider)
    : IQueryHandler<GetStorefrontActiveCampaignsQuery, IReadOnlyList<CampaignResponse>>
{
    public async Task<Result<IReadOnlyList<CampaignResponse>>> HandleAsync(
        GetStorefrontActiveCampaignsQuery query,
        CancellationToken cancellationToken)
    {
        var tenant = await tenantLookupService.GetBySlugAsync(
            query.StoreSlug.Trim(),
            cancellationToken);

        if (tenant is null || !tenant.IsActive)
        {
            return OrdersErrors.TenantNotFound;
        }

        var utcNow = dateTimeProvider.UtcNow;
        var campaigns = await campaignRepository.GetLiveByTenantAsNoTrackingAsync(
            tenant.Id,
            utcNow,
            cancellationToken);

        IReadOnlyList<CampaignResponse> response = campaigns
            .Select(c => c.ToCampaignResponse(utcNow))
            .ToList();

        return Result.Success(response);
    }
}
