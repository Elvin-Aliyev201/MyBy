using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Orders.Queries.GetTenantOrders;

public sealed class GetTenantOrdersQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IOrderRepository orderRepository)
    : IQueryHandler<GetTenantOrdersQuery, OrdersPagedResponse<OrderResponse>>
{
    public async Task<Result<OrdersPagedResponse<OrderResponse>>> HandleAsync(
        GetTenantOrdersQuery query,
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

        var (items, totalCount) = await orderRepository.GetPagedAsNoTrackingAsync(
            query.TenantId,
            query.Status,
            query.Page,
            query.PageSize,
            cancellationToken);

        return items.ToPagedOrderResponse(query.Page, query.PageSize, totalCount);
    }
}
