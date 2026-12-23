using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Discovery.Application.Abstractions;
using HPS.Modules.Discovery.Application.Contracts;
using HPS.Modules.Discovery.Application.Features.Common;
using HPS.Modules.Discovery.Domain.Constants;
using HPS.Modules.Discovery.Domain.Errors;
using HPS.Modules.Discovery.Domain.Models;

namespace HPS.Modules.Discovery.Application.Features.Layout.Queries.GetDiscoveryLayout;

public sealed class GetDiscoveryLayoutQueryHandler(
    IStoreConfigReader storeConfigReader,
    IDiscoveryConfigParser discoveryConfigParser,
    IDiscoveryCatalogReader discoveryCatalogReader,
    ICacheService cacheService)
    : IQueryHandler<GetDiscoveryLayoutQuery, DiscoveryLayoutResponse>
{
    private static readonly TimeSpan LayoutCacheDuration = TimeSpan.FromMinutes(5);
    public async Task<Result<DiscoveryLayoutResponse>> HandleAsync(
        GetDiscoveryLayoutQuery query,
        CancellationToken cancellationToken)
    {
        var snapshot = await storeConfigReader.GetPublishedBySlugAsync(query.StoreSlug, cancellationToken);
        if (snapshot is null)
        {
            return DiscoveryErrors.StoreConfigNotPublished;
        }

        var parseResult = discoveryConfigParser.Parse(snapshot.ConfigJson);
        if (parseResult.IsFailure)
        {
            return parseResult.Error;
        }

        var config = parseResult.Value;
        var normalizedCategorySlug = DiscoveryFacetBuilder.NormalizeOptionalSlug(query.CategorySlug);
        var catalogVersion = await cacheService.GetNamespaceVersionAsync(
            CacheKeys.CatalogNamespace(snapshot.TenantId),
            cancellationToken);
        var cacheKey = CacheKeys.DiscoveryLayout(
            snapshot.TenantId,
            snapshot.VersionNumber,
            catalogVersion,
            normalizedCategorySlug);

        var response = await cacheService.GetOrCreateAsync(
            cacheKey,
            async ct =>
            {
                var attributesByKey = DiscoveryFacetBuilder.BuildAttributeLookup(config);

                var enabledFilters = DiscoveryFacetBuilder.GetApplicableFilters(config, normalizedCategorySlug);
                var enabledSearches = config.Modules.Search
                    ? config.Search.Where(s => s.Enabled).OrderBy(s => s.SortOrder).ToList()
                    : [];

                var facetRequests = DiscoveryFacetBuilder.BuildFacetRequests(enabledFilters, attributesByKey);
                IReadOnlyDictionary<string, DiscoveryFacetSnapshot> facetsByFilterId =
                    new Dictionary<string, DiscoveryFacetSnapshot>(StringComparer.OrdinalIgnoreCase);

                if (facetRequests.Count > 0)
                {
                    var catalogResult = await discoveryCatalogReader.SearchAsync(
                        new DiscoveryCatalogQuery(
                            snapshot.TenantId,
                            normalizedCategorySlug,
                            null,
                            [],
                            facetRequests,
                            DiscoverySortOptions.Newest,
                            1,
                            1),
                        ct);

                    facetsByFilterId = DiscoveryFacetBuilder.IndexFacetsByFilterId(catalogResult.Facets);
                }

                var activeSlotKeys = new HashSet<string>(config.Layout.ActiveSlots, StringComparer.OrdinalIgnoreCase);

                var slots = snapshot.LayoutSlots
                    .Where(slot => activeSlotKeys.Contains(slot.SlotKey))
                    .Select(slot => BuildSlotResponse(
                        slot,
                        config.Layout.SlotTitles,
                        enabledSearches,
                        enabledFilters,
                        attributesByKey,
                        facetsByFilterId))
                    .ToList();

                return new DiscoveryLayoutResponse(
                    snapshot.TenantId,
                    snapshot.Slug,
                    snapshot.StoreName,
                    snapshot.VersionNumber,
                    normalizedCategorySlug,
                    slots);
            },
            LayoutCacheDuration,
            cancellationToken);

        return response;
    }

    private static DiscoverySlotResponse BuildSlotResponse(
        LayoutSlotSnapshot slot,
        IReadOnlyDictionary<string, string>? slotTitles,
        IReadOnlyList<DiscoverySearchConfig> enabledSearches,
        IReadOnlyList<DiscoveryFilterConfig> enabledFilters,
        IReadOnlyDictionary<string, DiscoveryAttributeConfig> attributesByKey,
        IReadOnlyDictionary<string, DiscoveryFacetSnapshot> facetsByFilterId)
    {
        var displayName = ResolveSlotTitle(slot, slotTitles);

        var searchWidgets = enabledSearches
            .Where(s => string.Equals(s.PlacementSlot, slot.SlotKey, StringComparison.OrdinalIgnoreCase))
            .OrderBy(s => s.SortOrder)
            .Select(s => new DiscoverySearchWidgetResponse(
                s.Id,
                s.DisplayName,
                s.Placeholder,
                s.PlacementSlot,
                s.MatchStrategy,
                s.MinChars,
                s.SortOrder))
            .ToList();

        var slotFilters = enabledFilters
            .Where(f => string.Equals(f.PlacementSlot, slot.SlotKey, StringComparison.OrdinalIgnoreCase))
            .ToList();

        var filterWidgets = DiscoveryFacetBuilder.BuildFilterWidgets(
            slotFilters,
            attributesByKey,
            facetsByFilterId);

        return new DiscoverySlotResponse(
            slot.SlotKey,
            displayName,
            slot.LayoutOrientation,
            slot.ResponsiveBehavior,
            slot.MaxWidgets,
            searchWidgets,
            filterWidgets);
    }

    private static string ResolveSlotTitle(
        LayoutSlotSnapshot slot,
        IReadOnlyDictionary<string, string>? slotTitles)
    {
        if (slotTitles is null || slotTitles.Count == 0)
        {
            return slot.DisplayName;
        }

        if (slotTitles.TryGetValue(slot.SlotKey, out var exactTitle) &&
            !string.IsNullOrWhiteSpace(exactTitle))
        {
            return exactTitle;
        }

        foreach (var pair in slotTitles)
        {
            if (string.Equals(pair.Key, slot.SlotKey, StringComparison.OrdinalIgnoreCase) &&
                !string.IsNullOrWhiteSpace(pair.Value))
            {
                return pair.Value;
            }
        }

        return slot.DisplayName;
    }
}
