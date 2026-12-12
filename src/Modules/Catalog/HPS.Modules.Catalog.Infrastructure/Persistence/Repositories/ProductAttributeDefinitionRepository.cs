using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Repositories;

internal sealed class ProductAttributeDefinitionRepository(CatalogDbContext dbContext)
    : EfRepository<ProductAttributeDefinition, CatalogDbContext>(dbContext), IProductAttributeDefinitionRepository
{
    public async Task<ProductAttributeDefinition?> GetByKeyAsync(
        Guid tenantId,
        string key,
        CancellationToken cancellationToken = default)
    {
        var normalizedKey = NormalizeKey(key);
        return await DbSet.FirstOrDefaultAsync(
            a => a.TenantId == tenantId && a.NormalizedKey == normalizedKey,
            cancellationToken);
    }

    public async Task<bool> ExistsByKeyAsync(
        Guid tenantId,
        string key,
        Guid? excludeAttributeId = null,
        CancellationToken cancellationToken = default)
    {
        var normalizedKey = NormalizeKey(key);
        return await DbSet
            .AsNoTracking()
            .AnyAsync(
                a => a.TenantId == tenantId
                    && a.NormalizedKey == normalizedKey
                    && (!excludeAttributeId.HasValue || a.Id != excludeAttributeId.Value),
                cancellationToken);
    }

    public async Task<IReadOnlyList<ProductAttributeDefinition>> GetByTenantAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(a => a.TenantId == tenantId)
            .OrderBy(a => a.Key)
            .ToListAsync(cancellationToken);
    }

    public async Task<bool> HasProductValuesAsync(
        Guid tenantId,
        Guid attributeDefinitionId,
        CancellationToken cancellationToken = default)
    {
        return await DbContext.ProductAttributeValues
            .AsNoTracking()
            .AnyAsync(
                v => v.TenantId == tenantId && v.AttributeDefinitionId == attributeDefinitionId,
                cancellationToken);
    }

    private static string NormalizeKey(string key) => key.Trim().ToUpperInvariant();
}
