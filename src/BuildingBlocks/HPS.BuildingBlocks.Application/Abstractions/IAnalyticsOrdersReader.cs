namespace HPS.BuildingBlocks.Application.Abstractions;

public sealed record AnalyticsOrderItemRecord(
    Guid ProductId,
    string ProductTitle,
    string Sku,
    int Quantity,
    decimal UnitPrice,
    decimal LineTotal);

public sealed record AnalyticsOrderRecord(
    Guid OrderId,
    string OrderNumber,
    Guid? StoreCustomerId,
    string CustomerName,
    string CustomerPhone,
    string? CustomerEmail,
    string Status,
    string PaymentMethod,
    string Currency,
    decimal SubtotalAmount,
    decimal DiscountAmount,
    string? CouponCode,
    decimal ShippingFee,
    decimal TotalAmount,
    DateTime CreatedAtUtc,
    IReadOnlyList<AnalyticsOrderItemRecord> Items);

public sealed record AnalyticsCartSummary(
    int ActiveCount,
    int ConvertedCount,
    int AbandonedCount);

public sealed record AnalyticsOrdersSnapshot(
    IReadOnlyList<AnalyticsOrderRecord> Orders,
    AnalyticsCartSummary Carts,
    int RegisteredCustomersTotal);

public interface IAnalyticsOrdersReader
{
    Task<AnalyticsOrdersSnapshot> GetOrdersSnapshotAsync(
        Guid tenantId,
        DateTime? fromUtc,
        DateTime toUtc,
        bool exclusiveUpperBound = false,
        CancellationToken cancellationToken = default);
}
