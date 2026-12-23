using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Repositories;

internal sealed class ProductRepository(CatalogDbContext dbContext)
    : EfRepository<Product, CatalogDbContext>(dbContext), IProductRepository
{
    private const int MinPage = 1;
    private const int MinPageSize = 1;
    private const int MaxPageSize = 100;

    public async Task<Product?> GetByIdWithAttributesAsync(
        Guid tenantId,
        Guid productId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .Include(p => p.AttributeValues)
            .FirstOrDefaultAsync(
                p => p.TenantId == tenantId && p.Id == productId,
                cancellationToken);
    }

    public async Task<Product?> GetByIdWithAttributesAsNoTrackingAsync(
        Guid tenantId,
        Guid productId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Include(p => p.AttributeValues)
            .FirstOrDefaultAsync(
                p => p.TenantId == tenantId && p.Id == productId,
                cancellationToken);
    }

    public async Task<Product?> GetBySlugAsync(
        Guid tenantId,
        string slug,
        bool activeOnly = false,
        CancellationToken cancellationToken = default)
    {
        return await BuildSlugQuery(tenantId, slug, activeOnly)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<Product?> GetBySlugWithAttributesAsync(
        Guid tenantId,
        string slug,
        bool activeOnly = false,
        CancellationToken cancellationToken = default)
    {
        return await BuildSlugQuery(tenantId, slug, activeOnly)
            .Include(p => p.AttributeValues)
            .FirstOrDefaultAsync(cancellationToken);
    }

    private IQueryable<Product> BuildSlugQuery(Guid tenantId, string slug, bool activeOnly)
    {
        var normalizedSlug = NormalizeValue(slug);
        var query = DbSet
            .AsNoTracking()
            .Where(p => p.TenantId == tenantId && p.NormalizedSlug == normalizedSlug);

        if (activeOnly)
        {
            query = query.Where(p => p.Status == ProductStatus.Active);
        }

        return query;
    }

    public async Task<bool> ExistsBySkuAsync(
        Guid tenantId,
        string sku,
        Guid? excludeProductId = null,
        CancellationToken cancellationToken = default)
    {
        var normalizedSku = NormalizeValue(sku);
        return await DbSet
            .AsNoTracking()
            .AnyAsync(
                p => p.TenantId == tenantId
                    && p.NormalizedSku == normalizedSku
                    && (!excludeProductId.HasValue || p.Id != excludeProductId.Value),
                cancellationToken);
    }

    public async Task<bool> ExistsBySlugAsync(
        Guid tenantId,
        string slug,
        Guid? excludeProductId = null,
        CancellationToken cancellationToken = default)
    {
        var normalizedSlug = NormalizeValue(slug);
        return await DbSet
            .AsNoTracking()
            .AnyAsync(
                p => p.TenantId == tenantId
                    && p.NormalizedSlug == normalizedSlug
                    && (!excludeProductId.HasValue || p.Id != excludeProductId.Value),
                cancellationToken);
    }

    public async Task<(IReadOnlyList<Product> Items, int TotalCount)> GetPagedAsync(
        Guid tenantId,
        Guid? categoryId,
        ProductStatus? status,
        string? searchTerm,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var normalizedPage = Math.Max(MinPage, page);
        var normalizedPageSize = Math.Clamp(pageSize, MinPageSize, MaxPageSize);

        var query = DbSet
            .AsNoTracking()
            .Where(p => p.TenantId == tenantId);

        if (categoryId.HasValue)
        {
            query = query.Where(p => p.CategoryId == categoryId.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(p => p.Status == status.Value);

            if (status.Value == ProductStatus.Active)
            {
                query = query.Where(p => DbContext.Categories.Any(c => c.Id == p.CategoryId && c.IsActive));
            }
        }

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            var term = searchTerm.Trim();
            query = query.Where(p =>
                p.Title.Contains(term)
                || p.Sku.Contains(term)
                || (p.Description != null && p.Description.Contains(term)));
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .Include(p => p.AttributeValues)
            .OrderByDescending(p => p.CreatedAtUtc)
            .ThenBy(p => p.Id)
            .Skip((normalizedPage - 1) * normalizedPageSize)
            .Take(normalizedPageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }

    public async Task<IReadOnlyList<Product>> GetByIdsForTenantAsync(
        Guid tenantId,
        IReadOnlyCollection<Guid> productIds,
        CancellationToken cancellationToken = default)
    {
        if (productIds.Count == 0)
        {
            return Array.Empty<Product>();
        }

        return await DbSet
            .Where(p => p.TenantId == tenantId && productIds.Contains(p.Id))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Product>> GetAllByTenantAsNoTrackingAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(p => p.TenantId == tenantId)
            .OrderBy(p => p.Sku)
            .ThenBy(p => p.Id)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyDictionary<string, Product>> GetByTenantSkusAsync(
        Guid tenantId,
        IReadOnlyCollection<string> normalizedSkus,
        CancellationToken cancellationToken = default)
    {
        var skuSet = normalizedSkus
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Select(NormalizeValue)
            .Distinct(StringComparer.Ordinal)
            .ToArray();

        if (skuSet.Length == 0)
        {
            return new Dictionary<string, Product>(StringComparer.OrdinalIgnoreCase);
        }

        return await DbSet
            .Where(p => p.TenantId == tenantId && skuSet.Contains(p.NormalizedSku))
            .ToDictionaryAsync(p => p.NormalizedSku, StringComparer.OrdinalIgnoreCase, cancellationToken);
    }

    private static string NormalizeValue(string value) => value.Trim().ToUpperInvariant();
}
