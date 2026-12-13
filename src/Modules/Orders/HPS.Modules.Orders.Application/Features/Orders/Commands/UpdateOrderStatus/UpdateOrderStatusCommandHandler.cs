using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Enums;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Orders.Commands.UpdateOrderStatus;

public sealed class UpdateOrderStatusCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICatalogCheckoutService catalogCheckoutService,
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

        if (command.Status == OrderStatus.Cancelled)
        {
            var quantitiesByProductId = order.Items
                .Where(i => !i.VariantId.HasValue)
                .GroupBy(i => i.ProductId)
                .ToDictionary(g => g.Key, g => g.Sum(i => i.Quantity));

            if (quantitiesByProductId.Count > 0)
            {
                await catalogCheckoutService.ReleaseStockAsync(
                    command.TenantId,
                    quantitiesByProductId,
                    cancellationToken);
            }

            var quantitiesByVariantId = order.Items
                .Where(i => i.VariantId.HasValue)
                .GroupBy(i => i.VariantId!.Value)
                .ToDictionary(g => g.Key, g => g.Sum(i => i.Quantity));

            if (quantitiesByVariantId.Count > 0)
            {
                await catalogCheckoutService.ReleaseVariantStockAsync(
                    command.TenantId,
                    quantitiesByVariantId,
                    cancellationToken);
            }
        }

        return order.ToOrderResponse();
    }
}
