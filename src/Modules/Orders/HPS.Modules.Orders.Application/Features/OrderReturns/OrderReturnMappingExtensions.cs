using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Domain.Entities;

namespace HPS.Modules.Orders.Application.Features.OrderReturns;

internal static class OrderReturnMappingExtensions
{
    public static OrderReturnItemResponse ToResponse(this OrderReturnItem item)
    {
        return new OrderReturnItemResponse(
            item.Id,
            item.OrderItemId,
            item.ProductId,
            item.VariantId,
            item.ProductTitleSnapshot,
            item.SkuSnapshot,
            item.VariantNameSnapshot,
            item.Quantity,
            item.UnitPrice,
            item.LineRefundAmount);
    }

    public static OrderReturnResponse ToResponse(this OrderReturn orderReturn)
    {
        var items = orderReturn.Items
            .Select(i => i.ToResponse())
            .ToList();

        return new OrderReturnResponse(
            orderReturn.Id,
            orderReturn.TenantId,
            orderReturn.OrderId,
            orderReturn.OrderNumber,
            orderReturn.ReturnNumber,
            orderReturn.Status,
            orderReturn.Reason,
            orderReturn.AdminNotes,
            orderReturn.RefundAmount,
            orderReturn.Currency,
            orderReturn.RestockItems,
            orderReturn.StockRestored,
            orderReturn.CreatedAtUtc,
            orderReturn.UpdatedAtUtc,
            orderReturn.ProcessedAtUtc,
            items);
    }
}
