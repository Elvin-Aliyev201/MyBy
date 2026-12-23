using System.Globalization;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Analytics.Application.Contracts;
using HPS.Modules.Analytics.Domain.Errors;
using HPS.Modules.Analytics.Domain.Services;

namespace HPS.Modules.Analytics.Application.Features.StoreAnalytics.Queries.GetStoreAnalyticsOverview;

public sealed class GetStoreAnalyticsOverviewQueryHandler(
    ITenantAccessService tenantAccessService,
    ICurrentUserContext currentUserContext,
    IDateTimeProvider dateTimeProvider,
    IAnalyticsOrdersReader ordersReader,
    IAnalyticsCatalogReader catalogReader,
    ICacheService cacheService)
    : IQueryHandler<GetStoreAnalyticsOverviewQuery, StoreAnalyticsOverviewResponse>
{
    private static readonly TimeSpan OverviewCacheDuration = TimeSpan.FromSeconds(60);
    private const string CancelledStatus = "Cancelled";
    private const string CompletedStatus = "Completed";
    private const string ActiveProductStatus = "Active";
    private const string DraftProductStatus = "Draft";
    private const string ArchivedProductStatus = "Archived";
    private const string DefaultCurrency = "AZN";
    private const string FallbackCategoryName = "Digər";
    private const int LowStockThreshold = 5;
    private const int TopProductsLimit = 10;
    private const int TopCouponsLimit = 10;
    private const int LowStockLimit = 8;
    private const int RecentOrdersLimit = 8;

    public async Task<Result<StoreAnalyticsOverviewResponse>> HandleAsync(
        GetStoreAnalyticsOverviewQuery query,
        CancellationToken cancellationToken)
    {
        if (!currentUserContext.IsAuthenticated || currentUserContext.UserId is not { } userId)
        {
            return AnalyticsErrors.Unauthorized;
        }

        var accessDecision = await tenantAccessService.CheckAccessAsync(
            query.TenantId,
            userId,
            TenantPermissions.AnalyticsView,
            cancellationToken);

        if (!accessDecision.TenantExists)
        {
            return AnalyticsErrors.TenantNotFound;
        }

        if (!accessDecision.HasAccess)
        {
            return AnalyticsErrors.TenantAccessDenied;
        }

        var dateRange = AnalyticsMetricsCalculator.ResolveDateRange(query.Range, dateTimeProvider.UtcNow);
        if (!dateRange.IsValid)
        {
            return AnalyticsErrors.InvalidDateRange;
        }

        var rangeKey = dateRange.NormalizedRange;
        var cacheKey = CacheKeys.AnalyticsOverview(query.TenantId, rangeKey);
        var cached = await cacheService.GetAsync<StoreAnalyticsOverviewResponse>(cacheKey, cancellationToken);
        if (cached is not null)
        {
            return Result.Success(cached);
        }

        DateTime? queryFromUtc = dateRange.NormalizedRange == AnalyticsMetricsCalculator.RangeAll
            ? null
            : dateRange.FromUtc;

        var currentOrdersSnapshot = await ordersReader.GetOrdersSnapshotAsync(
            query.TenantId,
            queryFromUtc,
            dateRange.ToUtc,
            exclusiveUpperBound: false,
            cancellationToken: cancellationToken);

        AnalyticsOrdersSnapshot? previousOrdersSnapshot = null;
        if (dateRange is { PreviousFromUtc: { } prevFromUtc, PreviousToUtc: { } prevToUtc })
        {
            previousOrdersSnapshot = await ordersReader.GetOrdersSnapshotAsync(
                query.TenantId,
                prevFromUtc,
                prevToUtc,
                exclusiveUpperBound: true,
                cancellationToken: cancellationToken);
        }

        var catalogSnapshot = await catalogReader.GetCatalogSnapshotAsync(
            query.TenantId,
            cancellationToken);

        var effectiveFromUtc = ResolveEffectiveFromUtc(
            dateRange.NormalizedRange,
            dateRange.FromUtc,
            dateRange.ToUtc,
            currentOrdersSnapshot.Orders);

        var allOrders = currentOrdersSnapshot.Orders;
        var currency = ResolveCurrency(allOrders, catalogSnapshot.Products);
        var nonCancelledOrders = allOrders.Where(o => !IsCancelled(o.Status)).ToList();
        var completedOrders = nonCancelledOrders.Where(o => IsCompleted(o.Status)).ToList();
        var cancelledOrders = allOrders.Where(o => IsCancelled(o.Status)).ToList();

        var primaryNonCancelledOrders = nonCancelledOrders
            .Where(o => IsMatchingCurrency(o.Currency, currency))
            .ToList();
        var primaryCompletedOrders = completedOrders
            .Where(o => IsMatchingCurrency(o.Currency, currency))
            .ToList();
        var primaryCancelledOrders = cancelledOrders
            .Where(o => IsMatchingCurrency(o.Currency, currency))
            .ToList();

        var grossRevenue = primaryNonCancelledOrders.Sum(o => o.TotalAmount);
        var completedRevenue = primaryCompletedOrders.Sum(o => o.TotalAmount);
        var cancelledRevenue = primaryCancelledOrders.Sum(o => o.TotalAmount);
        var netSubtotal = primaryNonCancelledOrders.Sum(o => o.SubtotalAmount);
        var totalDiscounts = primaryNonCancelledOrders.Sum(o => o.DiscountAmount);
        var shippingRevenue = primaryNonCancelledOrders.Sum(o => o.ShippingFee);
        var totalOrders = nonCancelledOrders.Count;
        var averageOrderValue = primaryNonCancelledOrders.Count > 0
            ? Math.Round(grossRevenue / primaryNonCancelledOrders.Count, 2, MidpointRounding.AwayFromZero)
            : 0m;

        decimal? revenueChangePct = null;
        decimal? ordersChangePct = null;
        decimal? aovChangePct = null;

        if (previousOrdersSnapshot is not null)
        {
            var prevNonCancelled = previousOrdersSnapshot.Orders.Where(o => !IsCancelled(o.Status)).ToList();
            var prevPrimaryNonCancelled = prevNonCancelled
                .Where(o => IsMatchingCurrency(o.Currency, currency))
                .ToList();
            var prevGrossRevenue = prevPrimaryNonCancelled.Sum(o => o.TotalAmount);
            var prevTotalOrders = prevNonCancelled.Count;
            var prevAov = prevPrimaryNonCancelled.Count > 0
                ? Math.Round(prevGrossRevenue / prevPrimaryNonCancelled.Count, 2, MidpointRounding.AwayFromZero)
                : 0m;

            revenueChangePct = AnalyticsMetricsCalculator.CalculateChangePct(grossRevenue, prevGrossRevenue);
            ordersChangePct = AnalyticsMetricsCalculator.CalculateChangePct(totalOrders, prevTotalOrders);
            aovChangePct = AnalyticsMetricsCalculator.CalculateChangePct(averageOrderValue, prevAov);
        }

        var carts = currentOrdersSnapshot.Carts;
        var totalCarts = carts.ActiveCount + carts.ConvertedCount + carts.AbandonedCount;
        var cartConversionRatePct = totalCarts > 0
            ? Math.Round(carts.ConvertedCount * 100m / totalCarts, 1, MidpointRounding.AwayFromZero)
            : 0m;

        var customerGroups = nonCancelledOrders
            .GroupBy(o => o.StoreCustomerId?.ToString() ?? o.CustomerPhone, StringComparer.OrdinalIgnoreCase)
            .ToList();
        var periodUniqueCustomers = customerGroups.Count;
        var repeatCustomersCount = customerGroups.Count(g => g.Count() > 1);
        var repeatCustomerRatePct = periodUniqueCustomers > 0
            ? Math.Round(repeatCustomersCount * 100m / periodUniqueCustomers, 1, MidpointRounding.AwayFromZero)
            : 0m;

        var catalogProductsById = catalogSnapshot.Products.ToDictionary(p => p.ProductId);

        var revenueTrend = BuildRevenueTrend(
            nonCancelledOrders,
            currency,
            effectiveFromUtc,
            dateRange.ToUtc,
            dateRange.UseWeeklyBuckets);

        var statusBreakdown = BuildStatusBreakdown(allOrders, currency);
        var paymentMethods = BuildPaymentBreakdown(nonCancelledOrders, currency);
        var topCoupons = BuildTopCoupons(nonCancelledOrders, currency);
        var topProducts = BuildTopProducts(nonCancelledOrders, catalogProductsById, currency);
        var categoryPerformance = BuildCategoryPerformance(nonCancelledOrders, catalogProductsById, currency);
        var inventory = BuildInventoryHealth(catalogSnapshot, currency);
        var lowStockProducts = BuildLowStockProducts(catalogSnapshot.Products);
        var recentOrders = BuildRecentOrders(allOrders);

        var response = new StoreAnalyticsOverviewResponse(
            query.TenantId,
            dateRange.NormalizedRange,
            effectiveFromUtc,
            dateRange.ToUtc,
            currency,
            grossRevenue,
            revenueChangePct,
            completedRevenue,
            cancelledRevenue,
            netSubtotal,
            totalDiscounts,
            shippingRevenue,
            totalOrders,
            ordersChangePct,
            averageOrderValue,
            aovChangePct,
            carts.ActiveCount,
            carts.ConvertedCount,
            carts.AbandonedCount,
            cartConversionRatePct,
            currentOrdersSnapshot.RegisteredCustomersTotal,
            periodUniqueCustomers,
            repeatCustomersCount,
            repeatCustomerRatePct,
            revenueTrend,
            statusBreakdown,
            paymentMethods,
            topCoupons,
            topProducts,
            categoryPerformance,
            inventory,
            lowStockProducts,
            recentOrders);

        await cacheService.SetAsync(cacheKey, response, OverviewCacheDuration, cancellationToken);

        return Result.Success(response);
    }

    private static bool IsCancelled(string status) =>
        string.Equals(status, CancelledStatus, StringComparison.OrdinalIgnoreCase);

    private static bool IsCompleted(string status) =>
        string.Equals(status, CompletedStatus, StringComparison.OrdinalIgnoreCase);

    private static DateTime ResolveEffectiveFromUtc(
        string normalizedRange,
        DateTime defaultFromUtc,
        DateTime toUtc,
        IReadOnlyList<AnalyticsOrderRecord> orders)
    {
        if (normalizedRange != AnalyticsMetricsCalculator.RangeAll || orders.Count == 0)
        {
            return defaultFromUtc;
        }

        var earliest = orders.Min(o => o.CreatedAtUtc);
        var earliestUtc = earliest.Kind == DateTimeKind.Utc
            ? earliest
            : DateTime.SpecifyKind(earliest, DateTimeKind.Utc);

        return earliestUtc < toUtc ? earliestUtc : toUtc;
    }

    private static string ResolveCurrency(
        IReadOnlyList<AnalyticsOrderRecord> orders,
        IReadOnlyList<AnalyticsProductRecord> products)
    {
        var orderCurrency = orders
            .Select(o => o.Currency)
            .FirstOrDefault(c => !string.IsNullOrWhiteSpace(c));

        if (!string.IsNullOrWhiteSpace(orderCurrency))
        {
            return orderCurrency.Trim().ToUpperInvariant();
        }

        var productCurrency = products
            .Select(p => p.Currency)
            .FirstOrDefault(c => !string.IsNullOrWhiteSpace(c));

        return !string.IsNullOrWhiteSpace(productCurrency)
            ? productCurrency.Trim().ToUpperInvariant()
            : DefaultCurrency;
    }

    private static bool IsMatchingCurrency(string? candidateCurrency, string primaryCurrency) =>
        string.IsNullOrWhiteSpace(primaryCurrency) ||
        string.IsNullOrWhiteSpace(candidateCurrency) ||
        string.Equals(candidateCurrency.Trim(), primaryCurrency, StringComparison.OrdinalIgnoreCase);

    private static IReadOnlyList<AnalyticsTimePoint> BuildRevenueTrend(
        IReadOnlyList<AnalyticsOrderRecord> nonCancelledOrders,
        string primaryCurrency,
        DateTime fromUtc,
        DateTime toUtc,
        bool useWeeklyBuckets)
    {
        var groupedByBucket = nonCancelledOrders
            .GroupBy(o => GetBucketStartUtc(o.CreatedAtUtc, useWeeklyBuckets))
            .ToDictionary(g => g.Key, g => g.ToList());

        var startBucket = GetBucketStartUtc(fromUtc, useWeeklyBuckets);
        var endBucket = GetBucketStartUtc(toUtc, useWeeklyBuckets);
        var stepDays = useWeeklyBuckets ? 7 : 1;

        var points = new List<AnalyticsTimePoint>();
        for (var cursor = startBucket; cursor <= endBucket; cursor = cursor.AddDays(stepDays))
        {
            var bucketOrders = groupedByBucket.GetValueOrDefault(cursor);
            var revenue = bucketOrders?
                .Where(o => IsMatchingCurrency(o.Currency, primaryCurrency))
                .Sum(o => o.TotalAmount) ?? 0m;
            var completedRevenue = bucketOrders?
                .Where(o => IsMatchingCurrency(o.Currency, primaryCurrency) && IsCompleted(o.Status))
                .Sum(o => o.TotalAmount) ?? 0m;
            var ordersCount = bucketOrders?.Count ?? 0;
            var unitsSold = bucketOrders?.Sum(o => o.Items.Sum(i => i.Quantity)) ?? 0;

            points.Add(new AnalyticsTimePoint(
                cursor,
                cursor.ToString("dd MMM", CultureInfo.InvariantCulture),
                revenue,
                completedRevenue,
                ordersCount,
                unitsSold));
        }

        return points;
    }

    private static DateTime GetBucketStartUtc(DateTime utcDateTime, bool useWeeklyBuckets)
    {
        var date = utcDateTime.Date;
        if (!useWeeklyBuckets)
        {
            return DateTime.SpecifyKind(date, DateTimeKind.Utc);
        }

        var diff = ((int)date.DayOfWeek - (int)DayOfWeek.Monday + 7) % 7;
        return DateTime.SpecifyKind(date.AddDays(-diff), DateTimeKind.Utc);
    }

    private static IReadOnlyList<AnalyticsStatusBreakdownItem> BuildStatusBreakdown(
        IReadOnlyList<AnalyticsOrderRecord> allOrders,
        string primaryCurrency)
    {
        var totalCount = allOrders.Count;
        if (totalCount == 0)
        {
            return [];
        }

        return allOrders
            .GroupBy(o => o.Status, StringComparer.OrdinalIgnoreCase)
            .Select(g =>
            {
                var count = g.Count();
                var revenue = g
                    .Where(o => IsMatchingCurrency(o.Currency, primaryCurrency))
                    .Sum(o => o.TotalAmount);
                var sharePct = Math.Round(count * 100m / totalCount, 1, MidpointRounding.AwayFromZero);
                return new AnalyticsStatusBreakdownItem(g.First().Status, count, revenue, sharePct);
            })
            .OrderByDescending(s => s.Count)
            .ThenByDescending(s => s.Revenue)
            .ToList();
    }

    private static IReadOnlyList<AnalyticsPaymentBreakdownItem> BuildPaymentBreakdown(
        IReadOnlyList<AnalyticsOrderRecord> nonCancelledOrders,
        string primaryCurrency)
    {
        var totalCount = nonCancelledOrders.Count;
        if (totalCount == 0)
        {
            return [];
        }

        return nonCancelledOrders
            .GroupBy(o => o.PaymentMethod, StringComparer.OrdinalIgnoreCase)
            .Select(g =>
            {
                var count = g.Count();
                var revenue = g
                    .Where(o => IsMatchingCurrency(o.Currency, primaryCurrency))
                    .Sum(o => o.TotalAmount);
                var sharePct = Math.Round(count * 100m / totalCount, 1, MidpointRounding.AwayFromZero);
                return new AnalyticsPaymentBreakdownItem(g.First().PaymentMethod, count, revenue, sharePct);
            })
            .OrderByDescending(p => p.Count)
            .ThenByDescending(p => p.Revenue)
            .ToList();
    }

    private static IReadOnlyList<AnalyticsCouponPerformanceItem> BuildTopCoupons(
        IReadOnlyList<AnalyticsOrderRecord> nonCancelledOrders,
        string primaryCurrency)
    {
        return nonCancelledOrders
            .Where(o =>
                !string.IsNullOrWhiteSpace(o.CouponCode) &&
                !o.CouponCode.TrimStart().StartsWith("AUTO:", StringComparison.OrdinalIgnoreCase))
            .GroupBy(o => o.CouponCode!.Trim(), StringComparer.OrdinalIgnoreCase)
            .Select(g => new AnalyticsCouponPerformanceItem(
                g.Key,
                g.Count(),
                g.Where(o => IsMatchingCurrency(o.Currency, primaryCurrency)).Sum(o => o.DiscountAmount),
                g.Where(o => IsMatchingCurrency(o.Currency, primaryCurrency)).Sum(o => o.TotalAmount)))
            .OrderByDescending(c => c.OrdersCount)
            .ThenByDescending(c => c.RevenueTotal)
            .Take(TopCouponsLimit)
            .ToList();
    }

    private static IReadOnlyList<AnalyticsTopProductItem> BuildTopProducts(
        IReadOnlyList<AnalyticsOrderRecord> nonCancelledOrders,
        IReadOnlyDictionary<Guid, AnalyticsProductRecord> catalogProductsById,
        string primaryCurrency)
    {
        var items = nonCancelledOrders
            .SelectMany(o => o.Items.Select(item => (OrderCurrency: o.Currency, Item: item)))
            .ToList();
        if (items.Count == 0)
        {
            return [];
        }

        var totalItemsRevenue = items
            .Where(x => IsMatchingCurrency(x.OrderCurrency, primaryCurrency))
            .Sum(x => x.Item.LineTotal);

        return items
            .GroupBy(x => x.Item.ProductId)
            .Select(g =>
            {
                catalogProductsById.TryGetValue(g.Key, out var product);
                var firstItem = g.First().Item;
                var title = !string.IsNullOrWhiteSpace(product?.Title) ? product.Title : firstItem.ProductTitle;
                var sku = !string.IsNullOrWhiteSpace(product?.Sku) ? product.Sku : firstItem.Sku;
                var unitsSold = g.Sum(x => x.Item.Quantity);
                var revenue = g
                    .Where(x => IsMatchingCurrency(x.OrderCurrency, primaryCurrency))
                    .Sum(x => x.Item.LineTotal);
                var sharePct = totalItemsRevenue > 0m
                    ? Math.Round(revenue * 100m / totalItemsRevenue, 1, MidpointRounding.AwayFromZero)
                    : 0m;
                var currentStock = product?.StockQuantity ?? 0;

                return new AnalyticsTopProductItem(
                    g.Key,
                    title,
                    sku,
                    unitsSold,
                    revenue,
                    sharePct,
                    currentStock);
            })
            .OrderByDescending(p => p.Revenue)
            .ThenByDescending(p => p.UnitsSold)
            .Take(TopProductsLimit)
            .ToList();
    }

    private static IReadOnlyList<AnalyticsCategoryPerformanceItem> BuildCategoryPerformance(
        IReadOnlyList<AnalyticsOrderRecord> nonCancelledOrders,
        IReadOnlyDictionary<Guid, AnalyticsProductRecord> catalogProductsById,
        string primaryCurrency)
    {
        var items = nonCancelledOrders
            .SelectMany(o => o.Items.Select(item => (OrderCurrency: o.Currency, Item: item)))
            .ToList();
        if (items.Count == 0)
        {
            return [];
        }

        var totalItemsRevenue = items
            .Where(x => IsMatchingCurrency(x.OrderCurrency, primaryCurrency))
            .Sum(x => x.Item.LineTotal);

        return items
            .Select(x =>
            {
                catalogProductsById.TryGetValue(x.Item.ProductId, out var product);
                var categoryId = product?.CategoryId ?? Guid.Empty;
                var categoryName = !string.IsNullOrWhiteSpace(product?.CategoryName)
                    ? product.CategoryName
                    : FallbackCategoryName;
                return (x.OrderCurrency, CategoryId: categoryId, CategoryName: categoryName, x.Item);
            })
            .GroupBy(x => x.CategoryId)
            .Select(g =>
            {
                var unitsSold = g.Sum(x => x.Item.Quantity);
                var revenue = g
                    .Where(x => IsMatchingCurrency(x.OrderCurrency, primaryCurrency))
                    .Sum(x => x.Item.LineTotal);
                var sharePct = totalItemsRevenue > 0m
                    ? Math.Round(revenue * 100m / totalItemsRevenue, 1, MidpointRounding.AwayFromZero)
                    : 0m;

                return new AnalyticsCategoryPerformanceItem(
                    g.Key,
                    g.First().CategoryName,
                    unitsSold,
                    revenue,
                    sharePct);
            })
            .OrderByDescending(c => c.Revenue)
            .ThenByDescending(c => c.UnitsSold)
            .ToList();
    }

    private static AnalyticsInventoryHealth BuildInventoryHealth(
        AnalyticsCatalogSnapshot catalogSnapshot,
        string primaryCurrency)
    {
        var products = catalogSnapshot.Products;
        var reviews = catalogSnapshot.Reviews;

        var activeCount = products.Count(p => string.Equals(p.Status, ActiveProductStatus, StringComparison.OrdinalIgnoreCase));
        var draftCount = products.Count(p => string.Equals(p.Status, DraftProductStatus, StringComparison.OrdinalIgnoreCase));
        var archivedCount = products.Count(p => string.Equals(p.Status, ArchivedProductStatus, StringComparison.OrdinalIgnoreCase));
        var nonArchivedProducts = products
            .Where(p => !string.Equals(p.Status, ArchivedProductStatus, StringComparison.OrdinalIgnoreCase))
            .ToList();
        var outOfStockCount = nonArchivedProducts.Count(p => p.StockQuantity <= 0);
        var lowStockCount = nonArchivedProducts.Count(p => p.StockQuantity > 0 && p.StockQuantity <= LowStockThreshold);
        var totalUnits = nonArchivedProducts.Sum(p => Math.Max(0, p.StockQuantity));
        var totalValue = nonArchivedProducts
            .Where(p => IsMatchingCurrency(p.Currency, primaryCurrency))
            .Sum(p => p.Price * Math.Max(0, p.StockQuantity));
        var approvedReviewsCount = Math.Max(0, reviews.TotalCount - reviews.PendingCount);
        var averageRating = Math.Round(reviews.AverageRating, 2, MidpointRounding.AwayFromZero);

        return new AnalyticsInventoryHealth(
            products.Count,
            activeCount,
            draftCount,
            archivedCount,
            outOfStockCount,
            lowStockCount,
            totalUnits,
            totalValue,
            approvedReviewsCount,
            reviews.PendingCount,
            averageRating);
    }

    private static IReadOnlyList<AnalyticsLowStockItem> BuildLowStockProducts(
        IReadOnlyList<AnalyticsProductRecord> products)
    {
        return products
            .Where(p =>
                !string.Equals(p.Status, ArchivedProductStatus, StringComparison.OrdinalIgnoreCase) &&
                p.StockQuantity <= LowStockThreshold)
            .OrderBy(p => p.StockQuantity)
            .ThenBy(p => p.Title, StringComparer.OrdinalIgnoreCase)
            .Take(LowStockLimit)
            .Select(p => new AnalyticsLowStockItem(
                p.ProductId,
                p.Title,
                p.Sku,
                p.CategoryName,
                p.Price,
                p.StockQuantity,
                p.Status))
            .ToList();
    }

    private static IReadOnlyList<AnalyticsRecentOrderItem> BuildRecentOrders(
        IReadOnlyList<AnalyticsOrderRecord> allOrders)
    {
        return allOrders
            .OrderByDescending(o => o.CreatedAtUtc)
            .Take(RecentOrdersLimit)
            .Select(o => new AnalyticsRecentOrderItem(
                o.OrderId,
                o.OrderNumber,
                o.CustomerName,
                o.Status,
                o.PaymentMethod,
                o.TotalAmount,
                o.Currency,
                o.Items.Sum(i => i.Quantity),
                o.CreatedAtUtc))
            .ToList();
    }
}
