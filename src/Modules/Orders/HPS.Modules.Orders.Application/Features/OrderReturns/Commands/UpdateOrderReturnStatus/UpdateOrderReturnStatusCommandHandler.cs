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

namespace HPS.Modules.Orders.Application.Features.OrderReturns.Commands.UpdateOrderReturnStatus;

public sealed class UpdateOrderReturnStatusCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICatalogCheckoutService catalogCheckoutService,
    IOrderReturnRepository orderReturnRepository,
    IDateTimeProvider dateTimeProvider,
    ITenantAuditLogger auditLogger,
    IOrdersUnitOfWork ordersUnitOfWork,
    ISharedTransactionCoordinator sharedTransactionCoordinator)
    : ICommandHandler<UpdateOrderReturnStatusCommand, OrderReturnResponse>
{
    private const string AuditActionOrderReturnStatusChanged = "order_return.status_changed";
    private const string AuditEntityOrderReturn = "OrderReturn";

    public async Task<Result<OrderReturnResponse>> HandleAsync(
        UpdateOrderReturnStatusCommand command,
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

        var orderReturn = await orderReturnRepository.GetByIdWithItemsAsync(
            command.TenantId,
            command.ReturnId,
            cancellationToken);

        if (orderReturn is null)
        {
            return OrdersErrors.OrderReturnNotFound;
        }

        var utcNow = dateTimeProvider.UtcNow;
        var transitionResult = orderReturn.TransitionStatus(command.Status, command.AdminNotes, utcNow);
        if (transitionResult.IsFailure)
        {
            return transitionResult.Error;
        }

        var shouldRestock = command.Status == OrderReturnStatus.Refunded
            && orderReturn.RestockItems
            && !orderReturn.StockRestored;

        if (shouldRestock)
        {
            orderReturn.MarkStockRestored();
        }

        var saveOutcome = await ordersUnitOfWork.SaveChangesSafeAsync(cancellationToken);
        if (!saveOutcome.IsSucceeded)
        {
            await transaction.RollbackAsync(CancellationToken.None);
            return OrdersErrors.OrderReturnConcurrencyConflict;
        }

        if (shouldRestock)
        {
            var quantitiesByProductId = orderReturn.Items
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

            var quantitiesByVariantId = orderReturn.Items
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

        await transaction.CommitAsync(cancellationToken);

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                command.TenantId,
                actorUserId,
                AuditActionOrderReturnStatusChanged,
                AuditEntityOrderReturn,
                orderReturn.Id.ToString(),
                $"{orderReturn.ReturnNumber} -> {command.Status}",
                cancellationToken);
        }

        return orderReturn.ToResponse();
    }
}
