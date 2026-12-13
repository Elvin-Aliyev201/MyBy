using HPS.BuildingBlocks.Application.Abstractions;
using HPS.Modules.Discovery.Application.Contracts;
using HPS.Modules.Discovery.Domain.Models;

namespace HPS.Modules.Discovery.Application.Features.Common;

internal static class DiscoveryFacetBuilder
{
    public sealed record ResolvedFilterTarget(
        string AttributeKey,
        string DataType,
        DiscoveryAttributeConfig? Attribute);

    public static IReadOnlyDictionary<string, DiscoveryAttributeConfig> BuildAttributeLookup(
        DiscoveryStoreConfig config)
    {
        var lookup = new Dictionary<string, DiscoveryAttributeConfig>(StringComparer.OrdinalIgnoreCase);
        foreach (var attribute in config.Attributes)
        {
            if (!string.IsNullOrWhiteSpace(attribute.Key))
            {
                lookup[attribute.Key] = attribute;
            }
        }

        return lookup;
    }

    public static IReadOnlyList<DiscoveryFilterConfig> GetApplicableFilters(
        DiscoveryStoreConfig config,
        string? categorySlug)
    {
        if (!config.Modules.Filters)
        {
            return [];
        }

        var normalizedCategory = NormalizeOptionalSlug(categorySlug);

        return config.Filters
            .Where(f => f.Enabled && f.TargetAttributes.Count > 0)
            .Where(f => normalizedCategory is null ||
                        f.CategoryScope is null ||
                        f.CategoryScope.Count == 0 ||
                        f.CategoryScope.Contains(normalizedCategory, StringComparer.OrdinalIgnoreCase))
            .OrderBy(f => f.SortOrder)
            .ToList();
    }

    public static ResolvedFilterTarget? ResolveTarget(
        DiscoveryFilterConfig filter,
        IReadOnlyDictionary<string, DiscoveryAttributeConfig> attributesByKey)
    {
        if (filter.TargetAttributes.Count == 0)
        {
            return null;
        }

        var attributeKey = filter.TargetAttributes[0];
        if (string.IsNullOrWhiteSpace(attributeKey))
        {
            return null;
        }

        if (string.Equals(attributeKey, DiscoveryApplicationConstants.BuiltInPriceTarget, StringComparison.OrdinalIgnoreCase))
        {
            return new ResolvedFilterTarget(
                DiscoveryApplicationConstants.BuiltInPriceTarget,
                DiscoveryApplicationConstants.DataTypeRange,
                null);
        }

        if (string.Equals(attributeKey, DiscoveryApplicationConstants.BuiltInCategoryTarget, StringComparison.OrdinalIgnoreCase))
        {
            return new ResolvedFilterTarget(
                DiscoveryApplicationConstants.BuiltInCategoryTarget,
                DiscoveryApplicationConstants.DataTypeSelect,
                null);
        }

        attributesByKey.TryGetValue(attributeKey, out var attribute);
        var dataType = attribute is not null && !string.IsNullOrWhiteSpace(attribute.DataType)
            ? attribute.DataType.Trim().ToLowerInvariant()
            : InferDataTypeFromFilterType(filter.FilterType);

        return new ResolvedFilterTarget(attributeKey, dataType, attribute);
    }

    public static IReadOnlyList<DiscoveryFacetRequest> BuildFacetRequests(
        IReadOnlyList<DiscoveryFilterConfig> filters,
        IReadOnlyDictionary<string, DiscoveryAttributeConfig> attributesByKey)
    {
        var requests = new List<DiscoveryFacetRequest>(filters.Count);

        foreach (var filter in filters)
        {
            var resolved = ResolveTarget(filter, attributesByKey);
            if (resolved is null)
            {
                continue;
            }

            requests.Add(new DiscoveryFacetRequest(
                filter.Id,
                resolved.AttributeKey,
                resolved.DataType));
        }

        return requests;
    }

    public static DiscoveryFilterWidgetResponse BuildFilterWidget(
        DiscoveryFilterConfig filter,
        IReadOnlyDictionary<string, DiscoveryAttributeConfig> attributesByKey,
        IReadOnlyDictionary<string, DiscoveryFacetSnapshot> facetsByFilterId)
    {
        facetsByFilterId.TryGetValue(filter.Id, out var facetSnapshot);
        var resolved = ResolveTarget(filter, attributesByKey);

        if (resolved is null)
        {
            return new DiscoveryFilterWidgetResponse(
                filter.Id,
                filter.DisplayName,
                filter.TargetAttributes,
                filter.FilterType,
                filter.PlacementSlot,
                filter.SortOrder,
                filter.CollapsedByDefault,
                null,
                null,
                null,
                null,
                []);
        }

        if (string.Equals(resolved.AttributeKey, DiscoveryApplicationConstants.BuiltInPriceTarget, StringComparison.OrdinalIgnoreCase))
        {
            return new DiscoveryFilterWidgetResponse(
                filter.Id,
                filter.DisplayName,
                filter.TargetAttributes,
                filter.FilterType,
                filter.PlacementSlot,
                filter.SortOrder,
                filter.CollapsedByDefault,
                null,
                facetSnapshot?.MinValue,
                facetSnapshot?.MaxValue,
                null,
                []);
        }

        if (string.Equals(resolved.AttributeKey, DiscoveryApplicationConstants.BuiltInCategoryTarget, StringComparison.OrdinalIgnoreCase))
        {
            var categoryOptions = facetSnapshot?.Options
                .Select(o => new DiscoveryFacetOptionResponse(o.Value, o.Value, o.Count, null))
                .ToList() ?? [];

            return new DiscoveryFilterWidgetResponse(
                filter.Id,
                filter.DisplayName,
                filter.TargetAttributes,
                filter.FilterType,
                filter.PlacementSlot,
                filter.SortOrder,
                filter.CollapsedByDefault,
                null,
                null,
                null,
                null,
                categoryOptions);
        }

        var attribute = resolved.Attribute;
        var unit = attribute?.Unit;

        if (string.Equals(resolved.DataType, DiscoveryApplicationConstants.DataTypeRange, StringComparison.OrdinalIgnoreCase))
        {
            var (rangeMin, rangeMax, rangeStep) = ResolveRangeBounds(attribute?.RangeBounds, facetSnapshot);

            return new DiscoveryFilterWidgetResponse(
                filter.Id,
                filter.DisplayName,
                filter.TargetAttributes,
                filter.FilterType,
                filter.PlacementSlot,
                filter.SortOrder,
                filter.CollapsedByDefault,
                unit,
                rangeMin,
                rangeMax,
                rangeStep,
                []);
        }

        var options = MergeAttributeOptions(attribute?.Options, facetSnapshot);

        return new DiscoveryFilterWidgetResponse(
            filter.Id,
            filter.DisplayName,
            filter.TargetAttributes,
            filter.FilterType,
            filter.PlacementSlot,
            filter.SortOrder,
            filter.CollapsedByDefault,
            unit,
            null,
            null,
            null,
            options);
    }

    public static IReadOnlyList<DiscoveryFilterWidgetResponse> BuildFilterWidgets(
        IReadOnlyList<DiscoveryFilterConfig> filters,
        IReadOnlyDictionary<string, DiscoveryAttributeConfig> attributesByKey,
        IReadOnlyDictionary<string, DiscoveryFacetSnapshot> facetsByFilterId) =>
        filters
            .OrderBy(f => f.SortOrder)
            .Select(f => BuildFilterWidget(f, attributesByKey, facetsByFilterId))
            .ToList();

    public static IReadOnlyDictionary<string, DiscoveryFacetSnapshot> IndexFacetsByFilterId(
        IReadOnlyList<DiscoveryFacetSnapshot> facets)
    {
        var map = new Dictionary<string, DiscoveryFacetSnapshot>(StringComparer.OrdinalIgnoreCase);
        foreach (var facet in facets)
        {
            map[facet.FilterId] = facet;
        }

        return map;
    }

    public static DiscoveryProductResponse ToProductResponse(DiscoveryProductSnapshot snapshot) =>
        new(
            snapshot.Id,
            snapshot.CategoryId,
            snapshot.CategorySlug,
            snapshot.Sku,
            snapshot.Title,
            snapshot.Slug,
            snapshot.Description,
            snapshot.Price,
            snapshot.CompareAtPrice,
            snapshot.Currency,
            snapshot.StockQuantity,
            snapshot.ImageUrls,
            snapshot.Attributes,
            snapshot.CreatedAtUtc);

    public static string? NormalizeOptionalSlug(string? slug) =>
        string.IsNullOrWhiteSpace(slug) ? null : slug.Trim();

    private static (decimal? Min, decimal? Max, decimal? Step) ResolveRangeBounds(
        DiscoveryRangeBoundsConfig? configuredBounds,
        DiscoveryFacetSnapshot? facetSnapshot)
    {
        if (configuredBounds is null)
        {
            return (facetSnapshot?.MinValue, facetSnapshot?.MaxValue, null);
        }

        var min = facetSnapshot?.MinValue is { } observedMin && observedMin < configuredBounds.Min
            ? observedMin
            : configuredBounds.Min;

        var max = facetSnapshot?.MaxValue is { } observedMax && observedMax > configuredBounds.Max
            ? observedMax
            : configuredBounds.Max;

        return (min, max, configuredBounds.Step);
    }

    private static IReadOnlyList<DiscoveryFacetOptionResponse> MergeAttributeOptions(
        IReadOnlyList<DiscoveryAttributeOptionConfig>? configuredOptions,
        DiscoveryFacetSnapshot? facetSnapshot)
    {
        var observedCounts = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        if (facetSnapshot is not null)
        {
            foreach (var option in facetSnapshot.Options)
            {
                observedCounts[option.Value] = observedCounts.GetValueOrDefault(option.Value) + option.Count;
            }
        }

        if (configuredOptions is { Count: > 0 })
        {
            return configuredOptions
                .Select(o => new DiscoveryFacetOptionResponse(
                    o.Value,
                    o.Label,
                    observedCounts.GetValueOrDefault(o.Value, 0),
                    o.Meta))
                .ToList();
        }

        if (facetSnapshot?.Options is { Count: > 0 })
        {
            return facetSnapshot.Options
                .Select(o => new DiscoveryFacetOptionResponse(o.Value, o.Value, o.Count, null))
                .ToList();
        }

        return [];
    }

    private static string InferDataTypeFromFilterType(string filterType) =>
        filterType.Trim().ToLowerInvariant() switch
        {
            DiscoveryApplicationConstants.FilterTypeRangeSlider => DiscoveryApplicationConstants.DataTypeRange,
            DiscoveryApplicationConstants.FilterTypeToggle => DiscoveryApplicationConstants.DataTypeBoolean,
            _ => DiscoveryApplicationConstants.DataTypeSelect
        };
}
