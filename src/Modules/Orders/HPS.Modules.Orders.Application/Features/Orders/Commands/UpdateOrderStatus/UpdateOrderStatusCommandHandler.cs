using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Orders.Commands.UpdateOrderStatus;

public sealed class UpdateOrderStatusCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IOrderRepository orderRepository,
    IOrdersUnitOfWork ordersUnitOfWork)
    : ICommandHandler<UpdateOrderStatusCommand, OrderResponse>
{
    public async Task<Result<OrderResponse>> HandleAsync(
        UpdateOrderStatusCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await OrdersTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            command.TenantId,
            cancellationToken);

        if (authResult.IsFailure)
        {
            return authResult.Error;
        }

        var order = await orderRepository.GetByIdWithItemsAsync(
            command.TenantId,
            command.OrderId,
            cancellationToken);

        if (order is null)
        {
            return OrdersErrors.OrderNotFound;
        }

        var transitionResult = order.TransitionStatus(command.Status);
        if (transitionResult.IsFailure)
        {
            return transitionResult.Error;
        }

        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        return order.ToOrderResponse();
    }
}
