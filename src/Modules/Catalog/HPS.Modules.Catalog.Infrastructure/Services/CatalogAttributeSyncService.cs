using System.Text.Json;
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
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };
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

            if (existing.DataType is CatalogAttributeDataType.Select or CatalogAttributeDataType.MultiSelect)
            {
                var allowedOptions = ParseOptionValues(incoming.OptionsJson);
                if (await HasValuesOutsideOptionsAsync(tenantId, existing.Id, existing.DataType, allowedOptions, cancellationToken))
                {
                    return Result.Failure(CatalogErrors.AttributeOptionInUseCannotDelete);
                }
            }
            else if (existing.DataType == CatalogAttributeDataType.Range)
            {
                var (min, max) = ParseRangeBounds(incoming.RangeBoundsJson);
                if (await HasValuesOutsideRangeAsync(tenantId, existing.Id, min, max, cancellationToken))
                {
                    return Result.Failure(CatalogErrors.AttributeRangeBoundsExcludeExistingValues);
                }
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

    private async Task<bool> HasValuesOutsideOptionsAsync(
        Guid tenantId,
        Guid attributeDefinitionId,
        CatalogAttributeDataType dataType,
        HashSet<string> allowedOptions,
        CancellationToken cancellationToken)
    {
        if (dataType == CatalogAttributeDataType.Select)
        {
            var distinctTextValues = await dbContext.ProductAttributeValues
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

        var arrayValues = await dbContext.ProductAttributeValues
            .AsNoTracking()
            .Where(v => v.TenantId == tenantId &&
                        v.AttributeDefinitionId == attributeDefinitionId &&
                        v.ValueArrayJson != null)
            .Select(v => v.ValueArrayJson!)
            .ToListAsync(cancellationToken);

        foreach (var rawJson in arrayValues)
        {
            var items = ParseStringArray(rawJson);
            if (items.Any(item => !string.IsNullOrWhiteSpace(item) && !allowedOptions.Contains(item.Trim())))
            {
                return true;
            }
        }

        return false;
    }

    private async Task<bool> HasValuesOutsideRangeAsync(
        Guid tenantId,
        Guid attributeDefinitionId,
        decimal? min,
        decimal? max,
        CancellationToken cancellationToken)
    {
        if (!min.HasValue && !max.HasValue)
        {
            return false;
        }

        return await dbContext.ProductAttributeValues
            .AsNoTracking()
            .AnyAsync(
                v => v.TenantId == tenantId &&
                     v.AttributeDefinitionId == attributeDefinitionId &&
                     v.ValueNumber.HasValue &&
                     ((min.HasValue && v.ValueNumber.Value < min.Value) ||
                      (max.HasValue && v.ValueNumber.Value > max.Value)),
                cancellationToken);
    }

    private static HashSet<string> ParseOptionValues(string? optionsJson)
    {
        var result = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        if (string.IsNullOrWhiteSpace(optionsJson))
        {
            return result;
        }

        try
        {
            var options = JsonSerializer.Deserialize<OptionValueItem[]>(optionsJson, JsonOptions);
            if (options is null)
            {
                return result;
            }

            foreach (var option in options)
            {
                if (!string.IsNullOrWhiteSpace(option?.Value))
                {
                    result.Add(option.Value.Trim());
                }
            }
        }
        catch (JsonException)
        {
        }

        return result;
    }

    private static (decimal? Min, decimal? Max) ParseRangeBounds(string? rangeBoundsJson)
    {
        if (string.IsNullOrWhiteSpace(rangeBoundsJson))
        {
            return (null, null);
        }

        try
        {
            var parsed = JsonSerializer.Deserialize<RangeBoundsItem>(rangeBoundsJson, JsonOptions);
            return parsed is null ? (null, null) : (parsed.Min, parsed.Max);
        }
        catch (JsonException)
        {
            return (null, null);
        }
    }

    private static IReadOnlyList<string> ParseStringArray(string rawJson)
    {
        if (string.IsNullOrWhiteSpace(rawJson))
        {
            return [];
        }

        try
        {
            return JsonSerializer.Deserialize<string[]>(rawJson, JsonOptions) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }

    private sealed record OptionValueItem(string? Value);

    private sealed record RangeBoundsItem(decimal? Min, decimal? Max);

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