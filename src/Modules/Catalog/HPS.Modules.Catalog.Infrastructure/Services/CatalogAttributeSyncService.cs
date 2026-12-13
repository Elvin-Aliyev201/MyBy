using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Enums;
using HPS.Modules.Catalog.Domain.Errors;
using HPS.Modules.Catalog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Catalog.Infrastructure.Services;

public sealed class CatalogAttributeSyncService(CatalogDbContext dbContext) : ICatalogAttributeSyncService
{
    public async Task<Result> ValidateSafeSyncAsync(
        Guid tenantId,
        IReadOnlyList<CatalogAttributeSyncItem> attributes,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(attributes);

        var existingDefinitions = await dbContext.ProductAttributeDefinitions
            .AsNoTracking()
            .Where(d => d.TenantId == tenantId)
            .ToListAsync(cancellationToken);

        if (existingDefinitions.Count == 0)
        {
            return Result.Success();
        }

        var inUseIds = (await dbContext.ProductAttributeValues
            .AsNoTracking()
            .Where(v => v.TenantId == tenantId)
            .Select(v => v.AttributeDefinitionId)
            .Distinct()
            .ToListAsync(cancellationToken))
            .ToHashSet();

        if (inUseIds.Count == 0)
        {
            return Result.Success();
        }

        var incomingByNormalizedKey = attributes
            .Where(a => !string.IsNullOrWhiteSpace(a.Key))
            .GroupBy(a => a.Key.Trim().ToUpperInvariant(), StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => g.First(), StringComparer.Ordinal);

        foreach (var existing in existingDefinitions)
        {
            if (!inUseIds.Contains(existing.Id))
            {
                continue;
            }

            if (!incomingByNormalizedKey.TryGetValue(existing.NormalizedKey, out var incoming))
            {
                return Result.Failure(CatalogErrors.AttributeInUseCannotDelete);
            }

            if (MapDataType(incoming.DataType) != existing.DataType)
            {
                return Result.Failure(CatalogErrors.AttributeInUseCannotModifyType);
            }
        }

        return Result.Success();
    }

    public async Task SyncAttributesAsync(
        Guid tenantId,
        IReadOnlyList<CatalogAttributeSyncItem> attributes,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(attributes);

        var existingDefinitions = await dbContext.ProductAttributeDefinitions
            .Where(d => d.TenantId == tenantId)
            .ToListAsync(cancellationToken);

        var existingByNormalizedKey = existingDefinitions
            .ToDictionary(d => d.NormalizedKey, StringComparer.Ordinal);

        var incomingByNormalizedKey = attributes
            .Where(a => !string.IsNullOrWhiteSpace(a.Key))
            .GroupBy(a => a.Key.Trim().ToUpperInvariant(), StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => g.First(), StringComparer.Ordinal);

        foreach (var (normalizedKey, item) in incomingByNormalizedKey)
        {
            var dataType = MapDataType(item.DataType);

            if (existingByNormalizedKey.TryGetValue(normalizedKey, out var existing))
            {
                existing.Update(
                    item.DisplayName,
                    dataType,
                    item.Unit,
                    item.OptionsJson,
                    item.RangeBoundsJson,
                    item.CategoryScopeJson,
                    item.IsFilterable,
                    item.IsSearchable,
                    item.IsRequired);
            }
            else
            {
                var created = ProductAttributeDefinition.Create(
                    tenantId,
                    item.Key,
                    item.DisplayName,
                    dataType,
                    item.Unit,
                    item.OptionsJson,
                    item.RangeBoundsJson,
                    item.CategoryScopeJson,
                    item.IsFilterable,
                    item.IsSearchable,
                    item.IsRequired);

                dbContext.ProductAttributeDefinitions.Add(created);
            }
        }

        foreach (var existing in existingDefinitions)
        {
            if (!incomingByNormalizedKey.ContainsKey(existing.NormalizedKey))
            {
                dbContext.ProductAttributeDefinitions.Remove(existing);
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);
    }

    private static CatalogAttributeDataType MapDataType(string dataType) =>
        dataType.Trim().ToLowerInvariant() switch
        {
            "select" => CatalogAttributeDataType.Select,
            "multi-select" => CatalogAttributeDataType.MultiSelect,
            "range" => CatalogAttributeDataType.Range,
            "boolean" => CatalogAttributeDataType.Boolean,
            "text" => CatalogAttributeDataType.Text,
            _ => throw new ArgumentOutOfRangeException(nameof(dataType), dataType, "Unsupported catalog attribute data type.")
        };
}