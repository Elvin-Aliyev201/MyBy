using HPS.BuildingBlocks.Application.Abstractions;
using HPS.Modules.Catalog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Catalog.Infrastructure.Services;

public sealed class AnalyticsCatalogReader(CatalogDbContext dbContext) : IAnalyticsCatalogReader
{
    private const string UnknownCategoryName = "—";

    public async Task<AnalyticsCatalogSnapshot> GetCatalogSnapshotAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        var categories = await dbContext.Categories
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId)
            .Select(c => new { c.Id, c.DisplayName })
            .ToDictionaryAsync(c => c.Id, c => c.DisplayName, cancellationToken);

        var productRows = await dbContext.Products
            .AsNoTracking()
            .Where(p => p.TenantId == tenantId)
            .Select(p => new
            {
                p.Id,
                p.CategoryId,
                p.Title,
                p.Sku,
                p.Price,
                p.Currency,
                p.StockQuantity,
                p.Status
            })
            .ToListAsync(cancellationToken);

        var products = productRows
            .Select(p => new AnalyticsProductRecord(
                p.Id,
                p.CategoryId,
                categories.GetValueOrDefault(p.CategoryId, UnknownCategoryName),
                p.Title,
                p.Sku,
                p.Price,
                p.Currency,
                p.StockQuantity,
                p.Status.ToString()))
            .ToList();

        var reviewsQuery = dbContext.ProductReviews
            .AsNoTracking()
            .Where(r => r.TenantId == tenantId);

        var totalReviews = await reviewsQuery.CountAsync(cancellationToken);
        var pendingReviews = await reviewsQuery.CountAsync(r => !r.IsApproved, cancellationToken);
        var approvedAvg = await reviewsQuery
            .Where(r => r.IsApproved)
            .Select(r => (double?)r.Rating)
            .AverageAsync(cancellationToken);

        var avgRating = approvedAvg.HasValue
            ? Math.Round(approvedAvg.Value, 2, MidpointRounding.AwayFromZero)
            : 0d;

        return new AnalyticsCatalogSnapshot(
            products,
            new AnalyticsReviewsSummary(avgRating, totalReviews, pendingReviews));
    }
}
