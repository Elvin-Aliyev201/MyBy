using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Repositories;

internal sealed class ProductVariantRepository(CatalogDbContext dbContext)
    : EfRepository<ProductVariant, CatalogDbContext>(dbContext), IProductVariantRepository
{
    public async Task<bool> ExistsBySkuAsync(
        Guid tenantId,
        string sku,
        Guid? excludeVariantId = null,
        CancellationToken cancellationToken = default)
    {
        var normalizedSku = NormalizeSku(sku);
        return await DbSet
            .AsNoTracking()
            .AnyAsync(
                v => v.TenantId == tenantId
                    && v.NormalizedSku == normalizedSku
                    && (!excludeVariantId.HasValue || v.Id != excludeVariantId.Value),
                cancellationToken);
    }

    public async Task<IReadOnlyList<ProductVariant>> GetByProductAsync(
        Guid tenantId,
        Guid productId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(v => v.TenantId == tenantId && v.ProductId == productId)
            .OrderBy(v => v.SortOrder)
            .ThenBy(v => v.Name)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ProductVariant>> GetActiveByProductAsync(
        Guid tenantId,
        Guid productId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(v => v.TenantId == tenantId && v.ProductId == productId && v.IsActive)
            .OrderBy(v => v.SortOrder)
            .ThenBy(v => v.Name)
            .ToListAsync(cancellationToken);
    }

    private static string NormalizeSku(string sku) => sku.Trim().ToUpperInvariant();
}
