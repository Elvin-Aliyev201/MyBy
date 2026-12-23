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

namespace HPS.Modules.Orders.Application.Features.Orders.Commands.BulkUpdateOrderStatus;

public sealed class BulkUpdateOrderStatusCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICatalogCheckoutService catalogCheckoutService,
    IOrderRepository orderRepository,
    ICampaignRepository campaignRepository,
    IDateTimeProvider dateTimeProvider,
    ITenantAuditLogger auditLogger,
    IOrdersUnitOfWork ordersUnitOfWork,
    ISharedTransactionCoordinator sharedTransactionCoordinator)
    : ICommandHandler<BulkUpdateOrderStatusCommand, BulkUpdateOrderStatusResponse>
{
    private const string AuditActionBulkOrderStatusChanged = "order.bulk_status_changed";
    private const string AuditEntityOrder = "Order";

    public async Task<Result<BulkUpdateOrderStatusResponse>> HandleAsync(
        BulkUpdateOrderStatusCommand command,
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

        var distinctOrderIds = DeduplicateOrderIds(command.OrderIds);
        var updatedIds = new List<Guid>();
        var errors = new List<string>();
        var updatedCount = 0;
        var skippedCount = 0;

        foreach (var orderId in distinctOrderIds)
        {
            await using var transaction = await sharedTransactionCoordinator.BeginTransactionAsync(cancellationToken);

            var order = await orderRepository.GetByIdWithItemsAsync(
                command.TenantId,
                orderId,
                cancellationToken);

            if (order is null)
            {
                skippedCount++;
                errors.Add($"Order '{orderId}': {OrdersErrors.OrderNotFound.Description}");
                continue;
            }

            var transitionResult = order.TransitionStatus(command.Status);
            if (transitionResult.IsFailure)
            {
                skippedCount++;
                errors.Add($"{order.OrderNumber}: {transitionResult.Error.Description}");
                continue;
            }

            var saveOutcome = await ordersUnitOfWork.SaveChangesSafeAsync(cancellationToken);
            if (!saveOutcome.IsSucceeded)
            {
                await transaction.RollbackAsync(CancellationToken.None);
                skippedCount++;
                errors.Add($"{order.OrderNumber}: {OrdersErrors.OrderConcurrencyConflict.Description}");
                continue;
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
            updatedCount++;
            updatedIds.Add(order.Id);
        }

        if (updatedCount > 0 && currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                command.TenantId,
                actorUserId,
                AuditActionBulkOrderStatusChanged,
                AuditEntityOrder,
                command.TenantId.ToString(),
                $"Updated {updatedCount} orders to {command.Status} (skipped {skippedCount})",
                cancellationToken);
        }

        return new BulkUpdateOrderStatusResponse(updatedCount, skippedCount, updatedIds, errors);
    }

    private static List<Guid> DeduplicateOrderIds(IReadOnlyList<Guid> orderIds)
    {
        var seen = new HashSet<Guid>();
        var result = new List<Guid>(orderIds.Count);

        foreach (var orderId in orderIds)
        {
            if (orderId != Guid.Empty && seen.Add(orderId))
            {
                result.Add(orderId);
            }
        }

        return result;
    }
}
