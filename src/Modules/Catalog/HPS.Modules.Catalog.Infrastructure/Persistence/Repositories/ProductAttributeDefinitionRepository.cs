using System.Text.Json;
using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Enums;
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

    public async Task<bool> HasValuesOutsideOptionsAsync(
        Guid tenantId,
        Guid attributeDefinitionId,
        CatalogAttributeDataType dataType,
        IReadOnlySet<string> allowedOptions,
        CancellationToken cancellationToken = default)
    {
        if (dataType == CatalogAttributeDataType.Select)
        {
            var distinctTextValues = await DbContext.ProductAttributeValues
                .AsNoTracking()
                .Where(v => v.TenantId == tenantId &&
                            v.AttributeDefinitionId == attributeDefinitionId &&
                            v.ValueText != null)
                .Select(v => v.ValueText!)
                .Distinct()
                .ToListAsync(cancellationToken);

            return distinctTextValues.Any(value =>
                !string.IsNullOrWhiteSpace(value) && !allowedOptions.Contains(value.Trim()));
        }

        var arrayValues = await DbContext.ProductAttributeValues
            .AsNoTracking()
            .Where(v => v.TenantId == tenantId &&
                        v.AttributeDefinitionId == attributeDefinitionId &&
                        v.ValueArrayJson != null)
            .Select(v => v.ValueArrayJson!)
            .ToListAsync(cancellationToken);

        foreach (var rawJson in arrayValues)
        {
            try
            {
                var items = JsonSerializer.Deserialize<string[]>(rawJson) ?? [];
                if (items.Any(item => !string.IsNullOrWhiteSpace(item) && !allowedOptions.Contains(item.Trim())))
                {
                    return true;
                }
            }
            catch (JsonException)
            {
            }
        }

        return false;
    }

    public async Task<bool> HasValuesOutsideRangeAsync(
        Guid tenantId,
        Guid attributeDefinitionId,
        decimal? min,
        decimal? max,
        CancellationToken cancellationToken = default)
    {
        if (!min.HasValue && !max.HasValue)
        {
            return false;
        }

        return await DbContext.ProductAttributeValues
            .AsNoTracking()
            .AnyAsync(
                v => v.TenantId == tenantId &&
                     v.AttributeDefinitionId == attributeDefinitionId &&
                     v.ValueNumber.HasValue &&
                     ((min.HasValue && v.ValueNumber.Value < min.Value) ||
                      (max.HasValue && v.ValueNumber.Value > max.Value)),
                cancellationToken);
    }

    private static string NormalizeKey(string key) => key.Trim().ToUpperInvariant();
}
