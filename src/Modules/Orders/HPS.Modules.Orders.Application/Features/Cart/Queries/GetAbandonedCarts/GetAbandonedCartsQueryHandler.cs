using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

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
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return OrdersApplicationConstants.UnauthorizedError;
        }

        var decision = await tenantLookupService.CheckAccessAsync(
            query.TenantId,
            userId.Value,
            requiredPermission: null,
            cancellationToken);

        if (!decision.TenantExists || decision.Tenant is null)
        {
            return OrdersErrors.TenantNotFound;
        }

        var hasPermission = decision.IsOwner ||
            (decision.HasAccess &&
             (decision.Permissions.Contains(TenantPermissions.OrdersRead) ||
              decision.Permissions.Contains(TenantPermissions.OrdersManage) ||
              decision.Permissions.Contains(TenantPermissions.AnalyticsView)));

        if (!hasPermission)
        {
            return OrdersErrors.TenantAccessDenied;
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
