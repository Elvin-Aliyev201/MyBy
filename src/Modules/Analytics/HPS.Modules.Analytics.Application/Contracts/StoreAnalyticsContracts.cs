namespace HPS.Modules.Analytics.Application.Contracts;

public sealed record StoreAnalyticsOverviewResponse(
    Guid TenantId,
    string Range,
    DateTime FromUtc,
    DateTime ToUtc,
    string Currency,
    decimal GrossRevenue,
    decimal? RevenueChangePct,
    decimal CompletedRevenue,
    decimal CancelledRevenue,
    decimal NetSubtotal,
    decimal TotalDiscounts,
    decimal ShippingRevenue,
    int TotalOrders,
    decimal? OrdersChangePct,
    decimal AverageOrderValue,
    decimal? AovChangePct,
    int ActiveCartsCount,
    int ConvertedCartsCount,
    int AbandonedCartsCount,
    decimal CartConversionRatePct,
    int RegisteredCustomersTotal,
    int PeriodUniqueCustomers,
    int RepeatCustomersCount,
    decimal RepeatCustomerRatePct,
    IReadOnlyList<AnalyticsTimePoint> RevenueTrend,
    IReadOnlyList<AnalyticsStatusBreakdownItem> StatusBreakdown,
    IReadOnlyList<AnalyticsPaymentBreakdownItem> PaymentMethods,
    IReadOnlyList<AnalyticsCouponPerformanceItem> TopCoupons,
    IReadOnlyList<AnalyticsTopProductItem> TopProducts,
    IReadOnlyList<AnalyticsCategoryPerformanceItem> CategoryPerformance,
    AnalyticsInventoryHealth Inventory,
    IReadOnlyList<AnalyticsLowStockItem> LowStockProducts,
    IReadOnlyList<AnalyticsRecentOrderItem> RecentOrders);

public sealed record AnalyticsTimePoint(
    DateTime BucketStartUtc,
    string Label,
    decimal Revenue,
    decimal CompletedRevenue,
    int OrdersCount,
    int UnitsSold);

public sealed record AnalyticsStatusBreakdownItem(
    string Status,
    int Count,
    decimal Revenue,
    decimal SharePct);

public sealed record AnalyticsPaymentBreakdownItem(
    string PaymentMethod,
    int Count,
    decimal Revenue,
    decimal SharePct);

public sealed record AnalyticsCouponPerformanceItem(
    string CouponCode,
    int OrdersCount,
    decimal DiscountTotal,
    decimal RevenueTotal);

public sealed record AnalyticsTopProductItem(
    Guid ProductId,
    string Title,
    string Sku,
    int UnitsSold,
    decimal Revenue,
    decimal RevenueSharePct,
    int CurrentStock);

public sealed record AnalyticsCategoryPerformanceItem(
    Guid CategoryId,
    string CategoryName,
    int UnitsSold,
    decimal Revenue,
    decimal RevenueSharePct);

public sealed record AnalyticsInventoryHealth(
    int TotalProducts,
    int ActiveProducts,
    int DraftProducts,
    int ArchivedProducts,
    int OutOfStockCount,
    int LowStockCount,
    int TotalInventoryUnits,
    decimal TotalInventoryValue,
    int ApprovedReviewsCount,
    int PendingReviewsCount,
    double AverageRating);

public sealed record AnalyticsLowStockItem(
    Guid ProductId,
    string Title,
    string Sku,
    string CategoryName,
    decimal Price,
    int StockQuantity,
    string Status);

public sealed record AnalyticsRecentOrderItem(
    Guid OrderId,
    string OrderNumber,
    string CustomerName,
    string Status,
    string PaymentMethod,
    decimal TotalAmount,
    string Currency,
    int ItemCount,
    DateTime CreatedAtUtc);
