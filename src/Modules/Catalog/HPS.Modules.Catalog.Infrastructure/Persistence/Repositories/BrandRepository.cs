using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Repositories;

internal sealed class BrandRepository(CatalogDbContext dbContext)
    : EfRepository<Brand, CatalogDbContext>(dbContext), IBrandRepository
{
    public async Task<bool> ExistsBySlugAsync(
        Guid tenantId,
        string slug,
        Guid? excludeBrandId = null,
        CancellationToken cancellationToken = default)
    {
        var normalizedSlug = NormalizeSlug(slug);
        return await DbSet
            .AsNoTracking()
            .AnyAsync(
                b => b.TenantId == tenantId
                    && b.NormalizedSlug == normalizedSlug
                    && (!excludeBrandId.HasValue || b.Id != excludeBrandId.Value),
                cancellationToken);
    }

    public async Task<IReadOnlyList<Brand>> GetByTenantAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(b => b.TenantId == tenantId)
            .OrderBy(b => b.SortOrder)
            .ThenBy(b => b.Name)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Brand>> GetActiveByTenantAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(b => b.TenantId == tenantId && b.IsActive)
            .OrderBy(b => b.SortOrder)
            .ThenBy(b => b.Name)
            .ToListAsync(cancellationToken);
    }

    private static string NormalizeSlug(string slug) => slug.Trim().ToUpperInvariant();
}
