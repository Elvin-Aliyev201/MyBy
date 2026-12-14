using System.Text.Json;
using System.Text.Json.Serialization;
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
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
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
                continue;
            }

            if (MapDataType(incoming.DataType) != existing.DataType)
            {
                return Result.Failure(CatalogErrors.AttributeInUseCannotModifyType);
            }

            if (existing.DataType is CatalogAttributeDataType.Select or CatalogAttributeDataType.MultiSelect)
            {
                var mergedOptions = MergeOptionValues(existing.OptionsJson, incoming.OptionsJson);
                if (await HasValuesOutsideOptionsAsync(tenantId, existing.Id, existing.DataType, mergedOptions, cancellationToken))
                {
                    return Result.Failure(CatalogErrors.AttributeOptionInUseCannotDelete);
                }
            }
            else if (existing.DataType == CatalogAttributeDataType.Range)
            {
                var (min, max) = MergeRangeBounds(existing.RangeBoundsJson, incoming.RangeBoundsJson);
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
                var effectiveOptionsJson =
                    dataType == existing.DataType &&
                    dataType is CatalogAttributeDataType.Select or CatalogAttributeDataType.MultiSelect
                        ? MergeOptionsJson(existing.OptionsJson, item.OptionsJson)
                        : item.OptionsJson;

                var effectiveRangeBoundsJson =
                    dataType == existing.DataType && dataType == CatalogAttributeDataType.Range
                        ? MergeRangeBoundsJson(existing.RangeBoundsJson, item.RangeBoundsJson)
                        : item.RangeBoundsJson;

                existing.Update(
                    item.DisplayName,
                    dataType,
                    item.Unit,
                    effectiveOptionsJson,
                    effectiveRangeBoundsJson,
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

    private static HashSet<string> MergeOptionValues(string? existingOptionsJson, string? incomingOptionsJson)
    {
        var merged = new HashSet<string>(ParseOptionValues(incomingOptionsJson), StringComparer.OrdinalIgnoreCase);
        foreach (var value in ParseOptionValues(existingOptionsJson))
        {
            merged.Add(value);
        }

        return merged;
    }

    private static string? MergeOptionsJson(string? existingOptionsJson, string? incomingOptionsJson)
    {
        var incoming = DeserializeOptions(incomingOptionsJson);
        var existing = DeserializeOptions(existingOptionsJson);

        if (incoming.Count == 0)
        {
            return existingOptionsJson;
        }

        if (existing.Count == 0)
        {
            return incomingOptionsJson;
        }

        var merged = new List<OptionFullItem>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var opt in incoming)
        {
            if (string.IsNullOrWhiteSpace(opt.Value))
            {
                continue;
            }

            var trimmedValue = opt.Value.Trim();
            if (seen.Add(trimmedValue))
            {
                merged.Add(opt);
            }
        }

        foreach (var opt in existing)
        {
            if (string.IsNullOrWhiteSpace(opt.Value))
            {
                continue;
            }

            var trimmedValue = opt.Value.Trim();
            if (seen.Add(trimmedValue))
            {
                merged.Add(opt);
            }
        }

        return merged.Count == 0 ? incomingOptionsJson : JsonSerializer.Serialize(merged, JsonOptions);
    }

    private static List<OptionFullItem> DeserializeOptions(string? optionsJson)
    {
        if (string.IsNullOrWhiteSpace(optionsJson))
        {
            return [];
        }

        try
        {
            return JsonSerializer.Deserialize<List<OptionFullItem>>(optionsJson, JsonOptions) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }

    private static HashSet<string> ParseOptionValues(string? optionsJson)
    {
        var result = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var option in DeserializeOptions(optionsJson))
        {
            if (!string.IsNullOrWhiteSpace(option.Value))
            {
                result.Add(option.Value.Trim());
            }
        }

        return result;
    }

    private static (decimal? Min, decimal? Max) MergeRangeBounds(string? existingJson, string? incomingJson)
    {
        var existing = ParseFullRangeBounds(existingJson);
        var incoming = ParseFullRangeBounds(incomingJson);
        if (existing is null)
        {
            return incoming is null ? (null, null) : (incoming.Min, incoming.Max);
        }

        if (incoming is null)
        {
            return (existing.Min, existing.Max);
        }

        decimal? min = existing.Min.HasValue && incoming.Min.HasValue
            ? Math.Min(existing.Min.Value, incoming.Min.Value)
            : existing.Min ?? incoming.Min;
        decimal? max = existing.Max.HasValue && incoming.Max.HasValue
            ? Math.Max(existing.Max.Value, incoming.Max.Value)
            : existing.Max ?? incoming.Max;

        return (min, max);
    }

    private static string? MergeRangeBoundsJson(string? existingJson, string? incomingJson)
    {
        var existing = ParseFullRangeBounds(existingJson);
        var incoming = ParseFullRangeBounds(incomingJson);
        if (existing is null)
        {
            return incomingJson;
        }

        if (incoming is null)
        {
            return existingJson;
        }

        var (min, max) = MergeRangeBounds(existingJson, incomingJson);
        var step = incoming.Step ?? existing.Step ?? 1m;
        return JsonSerializer.Serialize(new RangeBoundsItem(min, max, step), JsonOptions);
    }

    private static RangeBoundsItem? ParseFullRangeBounds(string? rangeBoundsJson)
    {
        if (string.IsNullOrWhiteSpace(rangeBoundsJson))
        {
            return null;
        }

        try
        {
            return JsonSerializer.Deserialize<RangeBoundsItem>(rangeBoundsJson, JsonOptions);
        }
        catch (JsonException)
        {
            return null;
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

    private sealed record OptionFullItem(string? Value, string? Label, JsonElement? Meta);

    private sealed record RangeBoundsItem(decimal? Min, decimal? Max, decimal? Step);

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