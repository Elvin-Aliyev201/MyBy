namespace HPS.BuildingBlocks.Application.Abstractions;

public sealed record AnalyticsProductRecord(
    Guid ProductId,
    Guid CategoryId,
    string CategoryName,
    string Title,
    string Sku,
    decimal Price,
    string Currency,
    int StockQuantity,
    string Status);

public sealed record AnalyticsReviewsSummary(
    double AverageRating,
    int TotalCount,
    int PendingCount);

public sealed record AnalyticsCatalogSnapshot(
    IReadOnlyList<AnalyticsProductRecord> Products,
    AnalyticsReviewsSummary Reviews);

public interface IAnalyticsCatalogReader
{
    Task<AnalyticsCatalogSnapshot> GetCatalogSnapshotAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default);
}
