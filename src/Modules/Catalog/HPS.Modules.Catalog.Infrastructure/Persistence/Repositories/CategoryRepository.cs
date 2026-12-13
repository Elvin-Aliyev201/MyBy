using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Repositories;

internal sealed class CategoryRepository(CatalogDbContext dbContext)
    : EfRepository<Category, CatalogDbContext>(dbContext), ICategoryRepository
{
    public async Task<Category?> GetBySlugAsync(
        Guid tenantId,
        string slug,
        CancellationToken cancellationToken = default)
    {
        var normalizedSlug = NormalizeSlug(slug);
        return await DbSet
            .AsNoTracking()
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId && c.NormalizedSlug == normalizedSlug,
                cancellationToken);
    }

    public async Task<bool> ExistsBySlugAsync(
        Guid tenantId,
        string slug,
        Guid? excludeCategoryId = null,
        CancellationToken cancellationToken = default)
    {
        var normalizedSlug = NormalizeSlug(slug);
        return await DbSet
            .AsNoTracking()
            .AnyAsync(
                c => c.TenantId == tenantId
                    && c.NormalizedSlug == normalizedSlug
                    && (!excludeCategoryId.HasValue || c.Id != excludeCategoryId.Value),
                cancellationToken);
    }

    public async Task<IReadOnlyList<Category>> GetByTenantAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId)
            .OrderBy(c => c.SortOrder)
            .ThenBy(c => c.DisplayName)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Category>> GetActiveByTenantAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId && c.IsActive)
            .OrderBy(c => c.SortOrder)
            .ThenBy(c => c.DisplayName)
            .ToListAsync(cancellationToken);
    }

    private static string NormalizeSlug(string slug) => slug.Trim().ToUpperInvariant();
}
