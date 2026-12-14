using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Orders.Queries.GetTenantOrderById;

public sealed class GetTenantOrderByIdQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IOrderRepository orderRepository)
    : IQueryHandler<GetTenantOrderByIdQuery, OrderResponse>
{
    public async Task<Result<OrderResponse>> HandleAsync(
        GetTenantOrderByIdQuery query,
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

        var order = await orderRepository.GetByIdWithItemsAsNoTrackingAsync(
            query.TenantId,
            query.OrderId,
            cancellationToken);

        if (order is null)
        {
            return OrdersErrors.OrderNotFound;
        }

        return order.ToOrderResponse();
    }
}
