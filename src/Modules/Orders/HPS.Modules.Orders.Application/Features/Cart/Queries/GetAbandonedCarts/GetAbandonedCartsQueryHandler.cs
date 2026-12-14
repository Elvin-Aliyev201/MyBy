using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Cart.Queries.GetAbandonedCarts;

public sealed class GetAbandonedCartsQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICartRepository cartRepository,
    IDateTimeProvider dateTimeProvider)
    : IQueryHandler<GetAbandonedCartsQuery, AbandonedCartsPagedResponse>
{
    public async Task<Result<AbandonedCartsPagedResponse>> HandleAsync(
        GetAbandonedCartsQuery query,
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
        var normalizedPage = Math.Max(1, query.Page);
        var normalizedPageSize = Math.Clamp(query.PageSize, 1, OrdersApplicationConstants.MaxPageSize);

        var (carts, totalCount, totalAbandonedValue, abandonedCount, activeCount) =
            await cartRepository.GetAbandonedPagedAsNoTrackingAsync(
                query.TenantId,
                utcNow,
                normalizedPage,
                normalizedPageSize,
                query.IncludeActive,
                cancellationToken);

        var items = carts
            .Select(c => c.ToAbandonedCartSummaryItem(utcNow))
            .ToList();

        var totalPages = totalCount == 0
            ? 0
            : (int)Math.Ceiling(totalCount / (double)normalizedPageSize);

        return new AbandonedCartsPagedResponse(
            items,
            totalCount,
            normalizedPage,
            normalizedPageSize,
            totalPages,
            totalAbandonedValue,
            abandonedCount,
            activeCount);
    }
}
