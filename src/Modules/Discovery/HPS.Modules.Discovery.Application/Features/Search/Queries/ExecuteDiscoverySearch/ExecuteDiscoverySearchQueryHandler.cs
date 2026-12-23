using System.Globalization;
using System.Text;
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

namespace HPS.Modules.Discovery.Application.Features.Search.Queries.ExecuteDiscoverySearch;

public sealed class ExecuteDiscoverySearchQueryHandler(
    IStoreConfigReader storeConfigReader,
    IDiscoveryConfigParser discoveryConfigParser,
    IDiscoveryCatalogReader discoveryCatalogReader,
    ICacheService cacheService)
    : IQueryHandler<ExecuteDiscoverySearchQuery, DiscoverySearchResponse>
{
    private static readonly TimeSpan SearchCacheDuration = TimeSpan.FromMinutes(2);
    public async Task<Result<DiscoverySearchResponse>> HandleAsync(
        ExecuteDiscoverySearchQuery query,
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

        if (!config.Modules.Products)
        {
            return DiscoveryErrors.ProductsModuleDisabled;
        }

        var sortBy = string.IsNullOrWhiteSpace(query.SortBy)
            ? DiscoverySortOptions.Newest
            : query.SortBy.Trim().ToLowerInvariant();

        if (!DiscoverySortOptions.IsValid(sortBy))
        {
            return DiscoveryErrors.InvalidSortOption(sortBy);
        }

        var normalizedCategorySlug = DiscoveryFacetBuilder.NormalizeOptionalSlug(query.CategorySlug);
        var trimmedSearchTerm = string.IsNullOrWhiteSpace(query.SearchTerm) ? null : query.SearchTerm.Trim();

        DiscoverySearchCriterion? searchCriterion = null;
        if (trimmedSearchTerm is not null)
        {
            var searchResolution = ResolveSearchCriterion(config, query.SearchId, trimmedSearchTerm);
            if (searchResolution.IsFailure)
            {
                return searchResolution.Error;
            }

            searchCriterion = searchResolution.Value;
        }

        var attributesByKey = DiscoveryFacetBuilder.BuildAttributeLookup(config);
        var filterResolution = ResolveFilterCriteria(config, query.Filters, attributesByKey);
        if (filterResolution.IsFailure)
        {
            return filterResolution.Error;
        }

        var (filterCriteria, appliedFilters) = filterResolution.Value;

        var canonicalKey = BuildCanonicalQueryKey(
            normalizedCategorySlug,
            query.SearchId,
            trimmedSearchTerm,
            sortBy,
            query.Page,
            query.PageSize,
            filterCriteria);
        var queryHash = CacheKeys.ComputeShortHash(canonicalKey);
        var catalogVersion = await cacheService.GetNamespaceVersionAsync(
            CacheKeys.CatalogNamespace(snapshot.TenantId),
            cancellationToken);
        var cacheKey = CacheKeys.DiscoverySearch(
            snapshot.TenantId,
            snapshot.VersionNumber,
            catalogVersion,
            queryHash);

        var response = await cacheService.GetOrCreateAsync(
            cacheKey,
            async ct =>
            {
                var applicableFilters = DiscoveryFacetBuilder.GetApplicableFilters(config, normalizedCategorySlug);
                var facetRequests = DiscoveryFacetBuilder.BuildFacetRequests(applicableFilters, attributesByKey);

                var catalogResult = await discoveryCatalogReader.SearchAsync(
                    new DiscoveryCatalogQuery(
                        snapshot.TenantId,
                        normalizedCategorySlug,
                        searchCriterion,
                        filterCriteria,
                        facetRequests,
                        sortBy,
                        query.Page,
                        query.PageSize),
                    ct);

                var facetsByFilterId = DiscoveryFacetBuilder.IndexFacetsByFilterId(catalogResult.Facets);
                var facets = DiscoveryFacetBuilder.BuildFilterWidgets(
                    applicableFilters,
                    attributesByKey,
                    facetsByFilterId);

                var products = catalogResult.Items
                    .Select(DiscoveryFacetBuilder.ToProductResponse)
                    .ToList();

                var totalPages = (int)Math.Ceiling(catalogResult.TotalCount / (double)query.PageSize);

                return new DiscoverySearchResponse(
                    snapshot.TenantId,
                    snapshot.Slug,
                    normalizedCategorySlug,
                    trimmedSearchTerm,
                    sortBy,
                    query.Page,
                    query.PageSize,
                    catalogResult.TotalCount,
                    totalPages,
                    appliedFilters,
                    facets,
                    products);
            },
            SearchCacheDuration,
            cancellationToken);

        return response;
    }

    private static string BuildCanonicalQueryKey(
        string? normalizedCategorySlug,
        string? searchId,
        string? trimmedSearchTerm,
        string sortBy,
        int page,
        int pageSize,
        IReadOnlyList<DiscoveryFilterCriterion> filterCriteria)
    {
        var builder = new StringBuilder();
        builder.Append(normalizedCategorySlug ?? string.Empty).Append('|')
            .Append(searchId?.Trim().ToLowerInvariant() ?? string.Empty).Append('|')
            .Append(trimmedSearchTerm ?? string.Empty).Append('|')
            .Append(sortBy).Append('|')
            .Append(page.ToString(CultureInfo.InvariantCulture)).Append('|')
            .Append(pageSize.ToString(CultureInfo.InvariantCulture));

        foreach (var criterion in filterCriteria.OrderBy(c => c.FilterId, StringComparer.OrdinalIgnoreCase))
        {
            builder.Append('|')
                .Append(criterion.FilterId.ToLowerInvariant()).Append(':')
                .Append(criterion.Min?.ToString(CultureInfo.InvariantCulture) ?? string.Empty).Append(',')
                .Append(criterion.Max?.ToString(CultureInfo.InvariantCulture) ?? string.Empty).Append(',')
                .Append(criterion.BoolValue?.ToString() ?? string.Empty).Append(',');

            if (criterion.Values is { Count: > 0 })
            {
                var orderedValues = criterion.Values
                    .OrderBy(v => v, StringComparer.OrdinalIgnoreCase);
                builder.Append(string.Join(';', orderedValues));
            }
        }

        return builder.ToString();
    }

    private static Result<DiscoverySearchCriterion> ResolveSearchCriterion(
        DiscoveryStoreConfig config,
        string? searchId,
        string trimmedTerm)
    {
        if (!config.Modules.Search)
        {
            return DiscoveryErrors.SearchModuleDisabled;
        }

        var normalizedSearchId = string.IsNullOrWhiteSpace(searchId) ? null : searchId.Trim();

        var searchConfig = normalizedSearchId is not null
            ? config.Search.FirstOrDefault(s =>
                s.Enabled && string.Equals(s.Id, normalizedSearchId, StringComparison.OrdinalIgnoreCase))
            : config.Search
                .Where(s => s.Enabled)
                .OrderBy(s => s.SortOrder)
                .FirstOrDefault();

        if (searchConfig is null)
        {
            return DiscoveryErrors.UnknownOrDisabledSearch(
                normalizedSearchId ?? DiscoveryApplicationConstants.DefaultSearchKey);
        }

        if (trimmedTerm.Length < searchConfig.MinChars)
        {
            return DiscoveryErrors.SearchTermTooShort(searchConfig.Id, searchConfig.MinChars);
        }

        return new DiscoverySearchCriterion(
            trimmedTerm,
            searchConfig.MatchStrategy,
            searchConfig.BuiltInFields,
            searchConfig.TargetAttributes);
    }

    private static Result<(IReadOnlyList<DiscoveryFilterCriterion> Criteria, IReadOnlyList<DiscoveryAppliedFilterResponse> Applied)>
        ResolveFilterCriteria(
            DiscoveryStoreConfig config,
            IReadOnlyList<DiscoveryFilterInput>? filterInputs,
            IReadOnlyDictionary<string, DiscoveryAttributeConfig> attributesByKey)
    {
        if (filterInputs is null || filterInputs.Count == 0)
        {
            return (Array.Empty<DiscoveryFilterCriterion>(), Array.Empty<DiscoveryAppliedFilterResponse>());
        }

        if (!config.Modules.Filters)
        {
            return DiscoveryErrors.FiltersModuleDisabled;
        }

        var enabledFiltersById = new Dictionary<string, DiscoveryFilterConfig>(StringComparer.OrdinalIgnoreCase);
        foreach (var filter in config.Filters)
        {
            if (filter.Enabled && !string.IsNullOrWhiteSpace(filter.Id))
            {
                enabledFiltersById[filter.Id] = filter;
            }
        }

        var criteria = new List<DiscoveryFilterCriterion>(filterInputs.Count);
        var applied = new List<DiscoveryAppliedFilterResponse>(filterInputs.Count);

        foreach (var input in filterInputs)
        {
            var normalizedFilterId = input.FilterId.Trim();
            if (!enabledFiltersById.TryGetValue(normalizedFilterId, out var filterConfig))
            {
                return DiscoveryErrors.UnknownOrDisabledFilter(normalizedFilterId);
            }

            var resolved = DiscoveryFacetBuilder.ResolveTarget(filterConfig, attributesByKey);
            if (resolved is null)
            {
                return DiscoveryErrors.UnknownOrDisabledFilter(filterConfig.Id);
            }

            var validated = ValidateAndBuildCriterion(filterConfig, resolved, input);
            if (validated.IsFailure)
            {
                return validated.Error;
            }

            var (criterion, appliedFilter) = validated.Value;
            criteria.Add(criterion);
            applied.Add(appliedFilter);
        }

        return (criteria, applied);
    }

    private static Result<(DiscoveryFilterCriterion Criterion, DiscoveryAppliedFilterResponse Applied)>
        ValidateAndBuildCriterion(
            DiscoveryFilterConfig filterConfig,
            DiscoveryFacetBuilder.ResolvedFilterTarget resolved,
            DiscoveryFilterInput input)
    {
        switch (resolved.DataType)
        {
            case DiscoveryApplicationConstants.DataTypeRange:
            {
                if (!input.Min.HasValue && !input.Max.HasValue)
                {
                    return DiscoveryErrors.InvalidFilterValue(
                        filterConfig.Id,
                        "At least one of min or max must be specified.");
                }

                if (input.Min.HasValue && input.Max.HasValue && input.Min.Value > input.Max.Value)
                {
                    return DiscoveryErrors.InvalidFilterValue(
                        filterConfig.Id,
                        "Minimum value cannot be greater than maximum value.");
                }

                return (
                    new DiscoveryFilterCriterion(
                        filterConfig.Id,
                        resolved.AttributeKey,
                        resolved.DataType,
                        null,
                        input.Min,
                        input.Max,
                        null),
                    new DiscoveryAppliedFilterResponse(
                        filterConfig.Id,
                        filterConfig.DisplayName,
                        null,
                        input.Min,
                        input.Max,
                        null));
            }

            case DiscoveryApplicationConstants.DataTypeBoolean:
            {
                if (!input.BoolValue.HasValue)
                {
                    return DiscoveryErrors.InvalidFilterValue(
                        filterConfig.Id,
                        "A boolean value is required.");
                }

                return (
                    new DiscoveryFilterCriterion(
                        filterConfig.Id,
                        resolved.AttributeKey,
                        resolved.DataType,
                        null,
                        null,
                        null,
                        input.BoolValue),
                    new DiscoveryAppliedFilterResponse(
                        filterConfig.Id,
                        filterConfig.DisplayName,
                        null,
                        null,
                        null,
                        input.BoolValue));
            }

            case DiscoveryApplicationConstants.DataTypeSelect:
            case DiscoveryApplicationConstants.DataTypeMultiSelect:
            {
                var values = input.Values?
                    .Where(v => !string.IsNullOrWhiteSpace(v))
                    .Select(v => v.Trim())
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList();

                if (values is null || values.Count == 0)
                {
                    return DiscoveryErrors.InvalidFilterValue(
                        filterConfig.Id,
                        "At least one value is required.");
                }

                return (
                    new DiscoveryFilterCriterion(
                        filterConfig.Id,
                        resolved.AttributeKey,
                        resolved.DataType,
                        values,
                        null,
                        null,
                        null),
                    new DiscoveryAppliedFilterResponse(
                        filterConfig.Id,
                        filterConfig.DisplayName,
                        values,
                        null,
                        null,
                        null));
            }

            default:
                return DiscoveryErrors.InvalidFilterValue(
                    filterConfig.Id,
                    $"Filter data type '{resolved.DataType}' is not supported.");
        }
    }
}
