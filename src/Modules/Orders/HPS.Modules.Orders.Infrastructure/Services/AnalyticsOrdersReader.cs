using HPS.BuildingBlocks.Application.Abstractions;
using HPS.Modules.Orders.Domain.Enums;
using HPS.Modules.Orders.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Orders.Infrastructure.Services;

public sealed class AnalyticsOrdersReader(OrdersDbContext dbContext) : IAnalyticsOrdersReader
{
    public async Task<AnalyticsOrdersSnapshot> GetOrdersSnapshotAsync(
        Guid tenantId,
        DateTime? fromUtc,
        DateTime toUtc,
        bool exclusiveUpperBound = false,
        CancellationToken cancellationToken = default)
    {
        var ordersQuery = dbContext.Orders
            .AsNoTracking()
            .Where(o => o.TenantId == tenantId);

        ordersQuery = exclusiveUpperBound
            ? ordersQuery.Where(o => o.CreatedAtUtc < toUtc)
            : ordersQuery.Where(o => o.CreatedAtUtc <= toUtc);

        if (fromUtc.HasValue)
        {
            var from = fromUtc.Value;
            ordersQuery = ordersQuery.Where(o => o.CreatedAtUtc >= from);
        }

        var orderRows = await ordersQuery
            .OrderByDescending(o => o.CreatedAtUtc)
            .Select(o => new
            {
                o.Id,
                o.OrderNumber,
                o.StoreCustomerId,
                o.CustomerName,
                o.CustomerPhone,
                o.CustomerEmail,
                o.Status,
                o.PaymentMethod,
                o.Currency,
                o.SubtotalAmount,
                o.DiscountAmount,
                o.CouponCode,
                o.ShippingFee,
                o.TotalAmount,
                o.CreatedAtUtc,
                Items = o.Items
                    .Select(i => new AnalyticsOrderItemRecord(
                        i.ProductId,
                        i.ProductTitleSnapshot,
                        i.SkuSnapshot,
                        i.Quantity,
                        i.UnitPrice,
                        i.LineTotal))
                    .ToList()
            })
            .ToListAsync(cancellationToken);

        var orders = orderRows
            .Select(o => new AnalyticsOrderRecord(
                o.Id,
                o.OrderNumber,
                o.StoreCustomerId,
                o.CustomerName,
                o.CustomerPhone,
                o.CustomerEmail,
                o.Status.ToString(),
                o.PaymentMethod.ToString(),
                o.Currency,
                o.SubtotalAmount,
                o.DiscountAmount,
                o.CouponCode,
                o.ShippingFee,
                o.TotalAmount,
                o.CreatedAtUtc,
                o.Items))
            .ToList();

        var cartsQuery = dbContext.Carts
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId);

        cartsQuery = exclusiveUpperBound
            ? cartsQuery.Where(c => c.CreatedAtUtc < toUtc)
            : cartsQuery.Where(c => c.CreatedAtUtc <= toUtc);

        if (fromUtc.HasValue)
        {
            var from = fromUtc.Value;
            cartsQuery = cartsQuery.Where(c => c.CreatedAtUtc >= from);
        }

        var convertedCount = await cartsQuery.CountAsync(c => c.Status == CartStatus.Converted, cancellationToken);
        var abandonedCount = await cartsQuery.CountAsync(
            c => c.Items.Any() && (c.Status == CartStatus.Abandoned || (c.Status == CartStatus.Active && c.ExpiresAtUtc < toUtc)),
            cancellationToken);
        var activeCount = await cartsQuery.CountAsync(
            c => c.Items.Any() && c.Status == CartStatus.Active && c.ExpiresAtUtc >= toUtc,
            cancellationToken);

        var registeredCustomersTotal = await dbContext.StoreCustomers
            .AsNoTracking()
            .CountAsync(c => c.TenantId == tenantId, cancellationToken);

        return new AnalyticsOrdersSnapshot(
            orders,
            new AnalyticsCartSummary(activeCount, convertedCount, abandonedCount),
            registeredCustomersTotal);
    }
}
