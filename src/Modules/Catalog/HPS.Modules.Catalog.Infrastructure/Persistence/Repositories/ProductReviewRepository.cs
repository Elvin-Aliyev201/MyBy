using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Repositories;

internal sealed class ProductReviewRepository(CatalogDbContext dbContext)
    : EfRepository<ProductReview, CatalogDbContext>(dbContext), IProductReviewRepository
{
    public async Task<ProductReview?> GetByIdForTenantAsync(
        Guid tenantId,
        Guid reviewId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet.FirstOrDefaultAsync(
            r => r.TenantId == tenantId && r.Id == reviewId,
            cancellationToken);
    }

    public async Task<IReadOnlyList<ProductReview>> GetApprovedByProductAsync(
        Guid tenantId,
        Guid productId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(r => r.TenantId == tenantId && r.ProductId == productId && r.IsApproved)
            .OrderByDescending(r => r.CreatedAtUtc)
            .ThenByDescending(r => r.Id)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ProductReviewDto>> GetByTenantWithProductTitleAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await (
            from review in DbSet.AsNoTracking()
            join product in DbContext.Products.AsNoTracking()
                on review.ProductId equals product.Id
            where review.TenantId == tenantId
            orderby review.CreatedAtUtc descending, review.Id descending
            select new ProductReviewDto(
                review.Id,
                review.ProductId,
                product.Title,
                review.AuthorName,
                review.Rating,
                review.Title,
                review.Comment,
                review.IsApproved,
                review.CreatedAtUtc))
            .ToListAsync(cancellationToken);
    }
}
