using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Data;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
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
    ICampaignRepository campaignRepository,
    IDateTimeProvider dateTimeProvider,
    ITenantAuditLogger auditLogger,
    IOrdersUnitOfWork ordersUnitOfWork,
    ISharedTransactionCoordinator sharedTransactionCoordinator)
    : ICommandHandler<UpdateOrderStatusCommand, OrderResponse>
{
    private const string AuditActionOrderStatusChanged = "order.status_changed";
    private const string AuditEntityOrder = "Order";

    public async Task<Result<OrderResponse>> HandleAsync(
        UpdateOrderStatusCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await OrdersTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            command.TenantId,
            cancellationToken,
            TenantPermissions.OrdersManage);

        if (authResult.IsFailure)
        {
            return authResult.Error;
        }

        await using var transaction = await sharedTransactionCoordinator.BeginTransactionAsync(cancellationToken);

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

        var saveOutcome = await ordersUnitOfWork.SaveChangesSafeAsync(cancellationToken);
        if (!saveOutcome.IsSucceeded)
        {
            await transaction.RollbackAsync(CancellationToken.None);
            return OrdersErrors.OrderConcurrencyConflict;
        }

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

            if (order.CampaignId.HasValue && order.DiscountAmount > 0m)
            {
                await campaignRepository.RevertUsageAtomicAsync(
                    command.TenantId,
                    order.CampaignId.Value,
                    order.DiscountAmount,
                    dateTimeProvider.UtcNow,
                    cancellationToken);
            }
        }

        await transaction.CommitAsync(cancellationToken);

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                command.TenantId,
                actorUserId,
                AuditActionOrderStatusChanged,
                AuditEntityOrder,
                order.Id.ToString(),
                $"{order.OrderNumber} -> {command.Status}",
                cancellationToken);
        }

        return order.ToOrderResponse();
    }
}
