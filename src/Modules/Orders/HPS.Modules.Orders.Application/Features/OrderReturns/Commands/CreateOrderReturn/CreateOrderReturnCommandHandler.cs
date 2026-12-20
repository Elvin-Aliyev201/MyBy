using System.Security.Cryptography;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Enums;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.OrderReturns.Commands.CreateOrderReturn;

public sealed class CreateOrderReturnCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IOrderRepository orderRepository,
    IOrderReturnRepository orderReturnRepository,
    IDateTimeProvider dateTimeProvider,
    ITenantAuditLogger auditLogger,
    IOrdersUnitOfWork ordersUnitOfWork)
    : ICommandHandler<CreateOrderReturnCommand, OrderReturnResponse>
{
    private const string ReturnNumberPrefix = "RMA";
    private const string AuditActionOrderReturnCreated = "order_return.created";
    private const string AuditEntityOrderReturn = "OrderReturn";

    public async Task<Result<OrderReturnResponse>> HandleAsync(
        CreateOrderReturnCommand command,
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

        var order = await orderRepository.GetByIdWithItemsAsNoTrackingAsync(
            command.TenantId,
            command.OrderId,
            cancellationToken);

        if (order is null)
        {
            return OrdersErrors.OrderNotFound;
        }

        if (order.Status != OrderStatus.Completed)
        {
            return OrdersErrors.OrderReturnNotEligible;
        }

        var existingReturns = await orderReturnRepository.GetByOrderAsNoTrackingAsync(
            command.TenantId,
            order.Id,
            cancellationToken);

        var activeReturns = existingReturns
            .Where(r => r.Status != OrderReturnStatus.Rejected)
            .ToList();

        var alreadyReturnedByItemId = activeReturns
            .SelectMany(r => r.Items)
            .GroupBy(i => i.OrderItemId)
            .ToDictionary(g => g.Key, g => g.Sum(i => i.Quantity));

        var alreadyRefundedAmount = activeReturns.Sum(r => r.RefundAmount);

        var orderItemsById = order.Items.ToDictionary(i => i.Id);

        var groupedRequestedItems = command.Items
            .GroupBy(i => i.OrderItemId)
            .Select(g => new CreateOrderReturnItemInput(g.Key, g.Sum(i => i.Quantity)))
            .ToList();

        var drafts = new List<OrderReturnItemDraft>(groupedRequestedItems.Count);
        var itemsRefundSum = 0m;

        foreach (var requested in groupedRequestedItems)
        {
            if (!orderItemsById.TryGetValue(requested.OrderItemId, out var orderItem))
            {
                return OrdersErrors.OrderReturnItemNotFound;
            }

            var alreadyReturned = alreadyReturnedByItemId.GetValueOrDefault(orderItem.Id);
            if (alreadyReturned + requested.Quantity > orderItem.Quantity)
            {
                return OrdersErrors.OrderReturnQuantityExceeded;
            }

            var lineRefund = Math.Round(orderItem.UnitPrice * requested.Quantity, 2, MidpointRounding.AwayFromZero);
            itemsRefundSum += lineRefund;

            drafts.Add(new OrderReturnItemDraft(
                orderItem.Id,
                orderItem.ProductId,
                orderItem.VariantId,
                orderItem.ProductTitleSnapshot,
                orderItem.SkuSnapshot,
                orderItem.VariantNameSnapshot,
                requested.Quantity,
                orderItem.UnitPrice));
        }

        var maxRefundable = Math.Max(0m, order.TotalAmount - alreadyRefundedAmount);
        var refundAmount = Math.Min(
            Math.Round(itemsRefundSum, 2, MidpointRounding.AwayFromZero),
            Math.Round(maxRefundable, 2, MidpointRounding.AwayFromZero));

        var utcNow = dateTimeProvider.UtcNow;
        var returnNumber = GenerateReturnNumber(utcNow);

        var orderReturn = OrderReturn.Create(
            command.TenantId,
            order.Id,
            order.OrderNumber,
            returnNumber,
            command.Reason,
            refundAmount,
            order.Currency,
            command.RestockItems,
            drafts);

        orderReturnRepository.Add(orderReturn);
        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                command.TenantId,
                actorUserId,
                AuditActionOrderReturnCreated,
                AuditEntityOrderReturn,
                orderReturn.Id.ToString(),
                $"{orderReturn.ReturnNumber} for {order.OrderNumber} ({refundAmount:F2} {order.Currency})",
                cancellationToken);
        }

        return orderReturn.ToResponse();
    }

    private static string GenerateReturnNumber(DateTime utcNow)
    {
        var randomSuffix = new string(RandomNumberGenerator.GetItems(
            OrdersApplicationConstants.OrderNumberRandomAlphabet.AsSpan(),
            OrdersApplicationConstants.OrderNumberRandomLength));
        return $"{ReturnNumberPrefix}-{utcNow:yyyyMMdd}-{randomSuffix}";
    }
}
