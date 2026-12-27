using System.Linq.Expressions;
using System.Text.Json;
using System.Text.Json.Serialization;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Text;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Enums;
using HPS.Modules.Catalog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Catalog.Infrastructure.Services;

public sealed class DiscoveryCatalogReader(CatalogDbContext dbContext) : IDiscoveryCatalogReader
{
    private const string LikeEscapeCharacter = "\\";
    private const string BuiltInPriceKey = "built_in:price";
    private const string BuiltInCategoryKey = "built_in:category";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public async Task<DiscoveryCatalogResult> SearchAsync(
        DiscoveryCatalogQuery query,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(query);

        var categories = await dbContext.Categories
            .AsNoTracking()
            .Where(c => c.TenantId == query.TenantId && c.IsActive)
            .Select(c => new CategoryLookup(c.Id, c.Slug, c.NormalizedSlug))
            .ToListAsync(cancellationToken);

        var categoriesById = categories.ToDictionary(c => c.Id, c => c.Slug);
        var categoriesByNormalizedSlug = categories.ToDictionary(
            c => c.NormalizedSlug,
            c => c.Id,
            StringComparer.Ordinal);

        var definitions = await dbContext.ProductAttributeDefinitions
            .AsNoTracking()
            .Where(a => a.TenantId == query.TenantId)
            .Select(a => new AttributeDefinitionLookup(a.Id, a.Key, a.NormalizedKey, a.DisplayName, a.DataType, a.Unit))
            .ToListAsync(cancellationToken);

        var definitionsById = definitions.ToDictionary(d => d.Id);
        var definitionsByNormalizedKey = definitions.ToDictionary(
            d => d.NormalizedKey,
            StringComparer.Ordinal);

        var activeCategoryIds = categoriesById.Keys.ToArray();

        IQueryable<Product> filteredQuery = dbContext.Products
            .AsNoTracking()
            .Where(p => p.TenantId == query.TenantId
                && p.Status == ProductStatus.Active
                && activeCategoryIds.Contains(p.CategoryId));

        if (!string.IsNullOrWhiteSpace(query.CategorySlug))
        {
            var normalizedCategorySlug = query.CategorySlug.Trim().ToUpperInvariant();
            if (!categoriesByNormalizedSlug.TryGetValue(normalizedCategorySlug, out var categoryId))
            {
                return new DiscoveryCatalogResult(
                    [],
                    0,
                    BuildEmptyFacets(query.FacetRequests));
            }

            filteredQuery = filteredQuery.Where(p => p.CategoryId == categoryId);
        }

        if (query.Search is not null && !string.IsNullOrWhiteSpace(query.Search.Term))
        {
            filteredQuery = ApplySearch(filteredQuery, query.Search, definitionsByNormalizedKey);
        }

        filteredQuery = ApplyFilters(
            filteredQuery,
            query.Filters,
            categoriesByNormalizedSlug,
            definitionsByNormalizedKey);

        var totalCount = await filteredQuery.CountAsync(cancellationToken);

        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        IReadOnlyList<DiscoveryProductSnapshot> items;
        if (totalCount == 0)
        {
            items = [];
        }
        else
        {
            var orderedQuery = ApplySorting(filteredQuery, query.SortBy);

            var products = await orderedQuery
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Include(p => p.AttributeValues)
                .AsSplitQuery()
                .ToListAsync(cancellationToken);

            items = products
                .Select(p => MapProduct(p, categoriesById, definitionsById))
                .ToList();
        }

        var facets = totalCount == 0
            ? BuildEmptyFacets(query.FacetRequests)
            : await ComputeFacetsAsync(
                query.TenantId,
                filteredQuery,
                query.FacetRequests,
                categoriesById,
                definitionsByNormalizedKey,
                cancellationToken);

        return new DiscoveryCatalogResult(items, totalCount, facets);
    }

    public async Task<DiscoverySuggestResult> SuggestAsync(
        Guid tenantId,
        string term,
        int limit,
        CancellationToken cancellationToken = default)
    {
        var clampedLimit = Math.Clamp(limit, 1, 10);
        if (string.IsNullOrWhiteSpace(term))
        {
            return new DiscoverySuggestResult([], [], []);
        }

        var expandedTerms = MultilingualSearchNormalizer.ExpandSearchTerms(term);
        var normalizedQuery = MultilingualSearchNormalizer.NormalizeForComparison(term);
        if (expandedTerms.Count == 0 || normalizedQuery.Length == 0)
        {
            return new DiscoverySuggestResult([], [], []);
        }

        var activeCategories = await dbContext.Categories
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId && c.IsActive)
            .Select(c => new { c.Id, c.DisplayName, c.Slug })
            .ToListAsync(cancellationToken);

        var categoriesById = activeCategories.ToDictionary(c => c.Id, c => c.Slug);
        var activeCategoryIds = categoriesById.Keys.ToArray();

        var matchedCategories = activeCategories
            .Where(c =>
                MultilingualSearchNormalizer.NormalizeForComparison(c.DisplayName).Contains(normalizedQuery, StringComparison.Ordinal) ||
                MultilingualSearchNormalizer.NormalizeForComparison(c.Slug).Contains(normalizedQuery, StringComparison.Ordinal))
            .Take(4)
            .Select(c => new DiscoverySuggestCategorySnapshot(c.Id, c.DisplayName, c.Slug))
            .ToList();

        var activeBrands = await dbContext.Brands
            .AsNoTracking()
            .Where(b => b.TenantId == tenantId && b.IsActive)
            .Select(b => new { b.Id, b.Name, b.Slug, b.LogoUrl })
            .ToListAsync(cancellationToken);

        var matchedBrands = activeBrands
            .Where(b =>
                MultilingualSearchNormalizer.NormalizeForComparison(b.Name).Contains(normalizedQuery, StringComparison.Ordinal) ||
                MultilingualSearchNormalizer.NormalizeForComparison(b.Slug).Contains(normalizedQuery, StringComparison.Ordinal))
            .Take(4)
            .Select(b => new DiscoverySuggestBrandSnapshot(b.Id, b.Name, b.Slug, b.LogoUrl))
            .ToList();

        var productPredicates = new List<Expression<Func<Product, bool>>>();
        foreach (var variant in expandedTerms)
        {
            var pattern = $"%{EscapeLike(variant)}%";
            productPredicates.Add(p => EF.Functions.Like(p.Title, pattern, LikeEscapeCharacter));
            productPredicates.Add(p => EF.Functions.Like(p.Sku, pattern, LikeEscapeCharacter));
            productPredicates.Add(p => p.Description != null && EF.Functions.Like(p.Description, pattern, LikeEscapeCharacter));
        }

        var sqlMatches = await dbContext.Products
            .AsNoTracking()
            .Where(p => p.TenantId == tenantId &&
                        p.Status == ProductStatus.Active &&
                        activeCategoryIds.Contains(p.CategoryId))
            .Where(CombineOr(productPredicates))
            .OrderByDescending(p => p.CreatedAtUtc)
            .Take(clampedLimit)
            .Select(p => new
            {
                p.Id,
                p.Title,
                p.Slug,
                p.Sku,
                p.Price,
                p.CompareAtPrice,
                p.Currency,
                p.ImageUrlsJson,
                p.CategoryId,
                p.StockQuantity
            })
            .ToListAsync(cancellationToken);

        var matchedProducts = sqlMatches
            .Select(p => new DiscoverySuggestProductSnapshot(
                p.Id,
                p.Title,
                p.Slug,
                p.Sku,
                p.Price,
                p.CompareAtPrice,
                p.Currency,
                DeserializeStringList(p.ImageUrlsJson).FirstOrDefault(),
                categoriesById.GetValueOrDefault(p.CategoryId, string.Empty),
                p.StockQuantity))
            .ToList();

        if (matchedProducts.Count < clampedLimit)
        {
            var matchedIds = matchedProducts.Select(p => p.Id).ToHashSet();
            var remaining = clampedLimit - matchedProducts.Count;

            var fallbackCandidates = await dbContext.Products
                .AsNoTracking()
                .Where(p => p.TenantId == tenantId &&
                            p.Status == ProductStatus.Active &&
                            activeCategoryIds.Contains(p.CategoryId) &&
                            !matchedIds.Contains(p.Id))
                .OrderByDescending(p => p.CreatedAtUtc)
                .Take(150)
                .Select(p => new
                {
                    p.Id,
                    p.Title,
                    p.Slug,
                    p.Sku,
                    p.Description,
                    p.Price,
                    p.CompareAtPrice,
                    p.Currency,
                    p.ImageUrlsJson,
                    p.CategoryId,
                    p.StockQuantity
                })
                .ToListAsync(cancellationToken);

            foreach (var candidate in fallbackCandidates)
            {
                if (matchedProducts.Count >= clampedLimit || remaining <= 0)
                {
                    break;
                }

                var isMatch =
                    MultilingualSearchNormalizer.NormalizeForComparison(candidate.Title).Contains(normalizedQuery, StringComparison.Ordinal) ||
                    MultilingualSearchNormalizer.NormalizeForComparison(candidate.Sku).Contains(normalizedQuery, StringComparison.Ordinal) ||
                    MultilingualSearchNormalizer.NormalizeForComparison(candidate.Description).Contains(normalizedQuery, StringComparison.Ordinal);

                if (isMatch)
                {
                    matchedProducts.Add(new DiscoverySuggestProductSnapshot(
                        candidate.Id,
                        candidate.Title,
                        candidate.Slug,
                        candidate.Sku,
                        candidate.Price,
                        candidate.CompareAtPrice,
                        candidate.Currency,
                        DeserializeStringList(candidate.ImageUrlsJson).FirstOrDefault(),
                        categoriesById.GetValueOrDefault(candidate.CategoryId, string.Empty),
                        candidate.StockQuantity));
                    remaining--;
                }
            }
        }

        return new DiscoverySuggestResult(matchedProducts, matchedCategories, matchedBrands);
    }

    private static IQueryable<Product> ApplySearch(
        IQueryable<Product> query,
        DiscoverySearchCriterion search,
        IReadOnlyDictionary<string, AttributeDefinitionLookup> definitionsByNormalizedKey)
    {
        var expandedTerms = MultilingualSearchNormalizer.ExpandSearchTerms(search.Term);
        if (expandedTerms.Count == 0)
        {
            return query.Where(_ => false);
        }

        var isPrefix = string.Equals(search.MatchStrategy, "prefix", StringComparison.OrdinalIgnoreCase);

        var builtInSet = new HashSet<string>(
            search.BuiltInFields.Select(f => f.Trim().ToLowerInvariant()),
            StringComparer.Ordinal);

        var targetDefinitionIds = search.TargetAttributeKeys
            .Where(k => !string.IsNullOrWhiteSpace(k))
            .Select(k => k.Trim().ToUpperInvariant())
            .Where(definitionsByNormalizedKey.ContainsKey)
            .Select(k => definitionsByNormalizedKey[k].Id)
            .Distinct()
            .ToArray();

        var predicates = new List<Expression<Func<Product, bool>>>();

        foreach (var variant in expandedTerms)
        {
            var escapedTerm = EscapeLike(variant);
            var scalarPattern = isPrefix ? $"{escapedTerm}%" : $"%{escapedTerm}%";
            var arrayPattern = isPrefix ? $"%\"{escapedTerm}%" : $"%{escapedTerm}%";

            if (builtInSet.Contains("title"))
            {
                predicates.Add(p => EF.Functions.Like(p.Title, scalarPattern, LikeEscapeCharacter));
            }

            if (builtInSet.Contains("sku"))
            {
                predicates.Add(p => EF.Functions.Like(p.Sku, scalarPattern, LikeEscapeCharacter));
            }

            if (builtInSet.Contains("description"))
            {
                predicates.Add(p => p.Description != null && EF.Functions.Like(p.Description, scalarPattern, LikeEscapeCharacter));
            }

            if (targetDefinitionIds.Length > 0)
            {
                predicates.Add(p => p.AttributeValues.Any(v =>
                    targetDefinitionIds.Contains(v.AttributeDefinitionId) &&
                    ((v.ValueText != null && EF.Functions.Like(v.ValueText, scalarPattern, LikeEscapeCharacter)) ||
                     (v.ValueArrayJson != null && EF.Functions.Like(v.ValueArrayJson, arrayPattern, LikeEscapeCharacter)))));
            }
        }

        if (predicates.Count == 0)
        {
            return query.Where(_ => false);
        }

        return query.Where(CombineOr(predicates));
    }

    private static IQueryable<Product> ApplyFilters(
        IQueryable<Product> query,
        IReadOnlyList<DiscoveryFilterCriterion> filters,
        IReadOnlyDictionary<string, Guid> categoriesByNormalizedSlug,
        IReadOnlyDictionary<string, AttributeDefinitionLookup> definitionsByNormalizedKey)
    {
        foreach (var filter in filters)
        {
            if (string.Equals(filter.AttributeKey, BuiltInPriceKey, StringComparison.OrdinalIgnoreCase))
            {
                if (filter.Min.HasValue)
                {
                    var min = filter.Min.Value;
                    query = query.Where(p => p.Price >= min);
                }

                if (filter.Max.HasValue)
                {
                    var max = filter.Max.Value;
                    query = query.Where(p => p.Price <= max);
                }

                continue;
            }

            if (string.Equals(filter.AttributeKey, BuiltInCategoryKey, StringComparison.OrdinalIgnoreCase))
            {
                if (filter.Values is not { Count: > 0 })
                {
                    continue;
                }

                var matchingCategoryIds = filter.Values
                    .Where(v => !string.IsNullOrWhiteSpace(v))
                    .Select(v => v.Trim().ToUpperInvariant())
                    .Where(categoriesByNormalizedSlug.ContainsKey)
                    .Select(v => categoriesByNormalizedSlug[v])
                    .Distinct()
                    .ToArray();

                query = matchingCategoryIds.Length == 0
                    ? query.Where(_ => false)
                    : query.Where(p => matchingCategoryIds.Contains(p.CategoryId));

                continue;
            }

            var normalizedKey = filter.AttributeKey.Trim().ToUpperInvariant();
            if (!definitionsByNormalizedKey.TryGetValue(normalizedKey, out var definition))
            {
                query = query.Where(_ => false);
                continue;
            }

            var definitionId = definition.Id;
            var dataType = string.IsNullOrWhiteSpace(filter.DataType)
                ? MapDataType(definition.DataType)
                : filter.DataType.Trim().ToLowerInvariant();

            switch (dataType)
            {
                case "range":
                {
                    var min = filter.Min;
                    var max = filter.Max;
                    query = query.Where(p => p.AttributeValues.Any(v =>
                        v.AttributeDefinitionId == definitionId &&
                        v.ValueNumber != null &&
                        (!min.HasValue || v.ValueNumber >= min.Value) &&
                        (!max.HasValue || v.ValueNumber <= max.Value)));
                    break;
                }

                case "boolean":
                {
                    if (filter.BoolValue.HasValue)
                    {
                        var boolValue = filter.BoolValue.Value;
                        query = query.Where(p => p.AttributeValues.Any(v =>
                            v.AttributeDefinitionId == definitionId &&
                            v.ValueBoolean == boolValue));
                    }

                    break;
                }

                case "select":
                {
                    if (filter.Values is not { Count: > 0 })
                    {
                        break;
                    }

                    var filterValues = filter.Values
                        .Where(v => !string.IsNullOrWhiteSpace(v))
                        .Select(v => v.Trim())
                        .Distinct(StringComparer.OrdinalIgnoreCase)
                        .ToArray();

                    if (filterValues.Length == 0)
                    {
                        query = query.Where(_ => false);
                    }
                    else
                    {
                        query = query.Where(p => p.AttributeValues.Any(v =>
                            v.AttributeDefinitionId == definitionId &&
                            v.ValueText != null &&
                            filterValues.Contains(v.ValueText)));
                    }

                    break;
                }

                case "multi-select":
                {
                    if (filter.Values is not { Count: > 0 })
                    {
                        break;
                    }

                    var likePatterns = filter.Values
                        .Where(v => !string.IsNullOrWhiteSpace(v))
                        .Select(v => JsonSerializer.Serialize(v.Trim(), JsonOptions))
                        .Distinct(StringComparer.OrdinalIgnoreCase)
                        .Select(token => $"%{EscapeLike(token)}%")
                        .ToArray();

                    if (likePatterns.Length == 0)
                    {
                        query = query.Where(_ => false);
                    }
                    else
                    {
                        var valuePredicate = BuildMultiSelectValuePredicate(definitionId, likePatterns);
                        query = query.Where(BuildProductHasAnyMatchingAttribute(valuePredicate));
                    }

                    break;
                }
            }
        }

        return query;
    }

    private static Expression<Func<ProductAttributeValue, bool>> BuildMultiSelectValuePredicate(
        Guid definitionId,
        IReadOnlyList<string> likePatterns)
    {
        var likePredicates = likePatterns
            .Select(pattern => (Expression<Func<ProductAttributeValue, bool>>)(v =>
                EF.Functions.Like(v.ValueArrayJson!, pattern, LikeEscapeCharacter)))
            .ToList();

        var combinedPatterns = CombineOr(likePredicates);
        var param = combinedPatterns.Parameters[0];

        var defCheck = ((Expression<Func<ProductAttributeValue, bool>>)(v =>
            v.AttributeDefinitionId == definitionId && v.ValueArrayJson != null));
        var replacedDefCheck = new ReplaceParameterVisitor(defCheck.Parameters[0], param).Visit(defCheck.Body);

        var fullBody = Expression.AndAlso(replacedDefCheck, combinedPatterns.Body);
        return Expression.Lambda<Func<ProductAttributeValue, bool>>(fullBody, param);
    }

    private static Expression<Func<Product, bool>> BuildProductHasAnyMatchingAttribute(
        Expression<Func<ProductAttributeValue, bool>> valuePredicate)
    {
        var productParam = Expression.Parameter(typeof(Product), "p");
        var attrValuesProp = Expression.Property(productParam, nameof(Product.AttributeValues));

        var anyMethod = typeof(Enumerable)
            .GetMethods()
            .First(m => m.Name == nameof(Enumerable.Any) && m.GetParameters().Length == 2)
            .MakeGenericMethod(typeof(ProductAttributeValue));

        var anyCall = Expression.Call(anyMethod, attrValuesProp, valuePredicate);
        return Expression.Lambda<Func<Product, bool>>(anyCall, productParam);
    }

    private static IQueryable<Product> ApplySorting(IQueryable<Product> query, string sortBy) =>
        sortBy.Trim().ToLowerInvariant() switch
        {
            "price_asc" => query.OrderBy(p => p.Price).ThenByDescending(p => p.CreatedAtUtc),
            "price_desc" => query.OrderByDescending(p => p.Price).ThenByDescending(p => p.CreatedAtUtc),
            "title_asc" => query.OrderBy(p => p.Title).ThenByDescending(p => p.CreatedAtUtc),
            _ => query.OrderByDescending(p => p.CreatedAtUtc)
        };

    private async Task<IReadOnlyList<DiscoveryFacetSnapshot>> ComputeFacetsAsync(
        Guid tenantId,
        IQueryable<Product> filteredQuery,
        IReadOnlyList<DiscoveryFacetRequest> facetRequests,
        IReadOnlyDictionary<Guid, string> categoriesById,
        IReadOnlyDictionary<string, AttributeDefinitionLookup> definitionsByNormalizedKey,
        CancellationToken cancellationToken)
    {
        if (facetRequests.Count == 0)
        {
            return [];
        }

        var filteredProductIdsQuery = filteredQuery.Select(p => p.Id);

        var needsPriceFacet = facetRequests.Any(r =>
            string.Equals(r.AttributeKey, BuiltInPriceKey, StringComparison.OrdinalIgnoreCase));
        var needsCategoryFacet = facetRequests.Any(r =>
            string.Equals(r.AttributeKey, BuiltInCategoryKey, StringComparison.OrdinalIgnoreCase));

        (decimal? Min, decimal? Max)? priceBounds = null;
        if (needsPriceFacet)
        {
            var bounds = await filteredQuery
                .GroupBy(_ => 1)
                .Select(g => new
                {
                    Min = g.Min(p => (decimal?)p.Price),
                    Max = g.Max(p => (decimal?)p.Price)
                })
                .FirstOrDefaultAsync(cancellationToken);

            priceBounds = bounds is null ? (null, null) : (bounds.Min, bounds.Max);
        }

        IReadOnlyList<DiscoveryFacetOptionSnapshot> categoryOptions = [];
        if (needsCategoryFacet)
        {
            var categoryCounts = await filteredQuery
                .GroupBy(p => p.CategoryId)
                .Select(g => new { CategoryId = g.Key, Count = g.Count() })
                .ToListAsync(cancellationToken);

            categoryOptions = categoryCounts
                .Where(c => categoriesById.ContainsKey(c.CategoryId))
                .Select(c => new DiscoveryFacetOptionSnapshot(categoriesById[c.CategoryId], c.Count))
                .OrderByDescending(o => o.Count)
                .ThenBy(o => o.Value, StringComparer.Ordinal)
                .ToList();
        }

        var rangeDefIds = new List<Guid>();
        var boolDefIds = new List<Guid>();
        var selectDefIds = new List<Guid>();
        var multiSelectDefIds = new List<Guid>();

        foreach (var req in facetRequests)
        {
            if (string.Equals(req.AttributeKey, BuiltInPriceKey, StringComparison.OrdinalIgnoreCase) ||
                string.Equals(req.AttributeKey, BuiltInCategoryKey, StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            if (!definitionsByNormalizedKey.TryGetValue(req.AttributeKey.Trim().ToUpperInvariant(), out var def))
            {
                continue;
            }

            var dataType = string.IsNullOrWhiteSpace(req.DataType)
                ? MapDataType(def.DataType)
                : req.DataType.Trim().ToLowerInvariant();

            switch (dataType)
            {
                case "range":
                    rangeDefIds.Add(def.Id);
                    break;
                case "boolean":
                    boolDefIds.Add(def.Id);
                    break;
                case "select":
                    selectDefIds.Add(def.Id);
                    break;
                case "multi-select":
                    multiSelectDefIds.Add(def.Id);
                    break;
            }
        }

        var rangeFacetsByDefId = new Dictionary<Guid, (decimal? Min, decimal? Max)>();
        if (rangeDefIds.Count > 0)
        {
            var distinctRangeIds = rangeDefIds.Distinct().ToArray();
            var rangeAggs = await dbContext.ProductAttributeValues
                .AsNoTracking()
                .Where(v => v.TenantId == tenantId &&
                            distinctRangeIds.Contains(v.AttributeDefinitionId) &&
                            filteredProductIdsQuery.Contains(v.ProductId) &&
                            v.ValueNumber != null)
                .GroupBy(v => v.AttributeDefinitionId)
                .Select(g => new
                {
                    DefId = g.Key,
                    Min = g.Min(v => v.ValueNumber),
                    Max = g.Max(v => v.ValueNumber)
                })
                .ToListAsync(cancellationToken);

            foreach (var agg in rangeAggs)
            {
                rangeFacetsByDefId[agg.DefId] = (agg.Min, agg.Max);
            }
        }

        var boolFacetsByDefId = new Dictionary<Guid, IReadOnlyList<DiscoveryFacetOptionSnapshot>>();
        if (boolDefIds.Count > 0)
        {
            var distinctBoolIds = boolDefIds.Distinct().ToArray();
            var boolAggs = await dbContext.ProductAttributeValues
                .AsNoTracking()
                .Where(v => v.TenantId == tenantId &&
                            distinctBoolIds.Contains(v.AttributeDefinitionId) &&
                            filteredProductIdsQuery.Contains(v.ProductId) &&
                            v.ValueBoolean != null)
                .GroupBy(v => new { v.AttributeDefinitionId, Value = v.ValueBoolean!.Value })
                .Select(g => new
                {
                    g.Key.AttributeDefinitionId,
                    g.Key.Value,
                    Count = g.Count()
                })
                .ToListAsync(cancellationToken);

            foreach (var group in boolAggs.GroupBy(x => x.AttributeDefinitionId))
            {
                boolFacetsByDefId[group.Key] = group
                    .Select(x => new DiscoveryFacetOptionSnapshot(x.Value ? "true" : "false", x.Count))
                    .OrderByDescending(o => o.Value, StringComparer.Ordinal)
                    .ToList();
            }
        }

        var selectFacetsByDefId = new Dictionary<Guid, IReadOnlyList<DiscoveryFacetOptionSnapshot>>();
        if (selectDefIds.Count > 0)
        {
            var distinctSelectIds = selectDefIds.Distinct().ToArray();
            var selectAggs = await dbContext.ProductAttributeValues
                .AsNoTracking()
                .Where(v => v.TenantId == tenantId &&
                            distinctSelectIds.Contains(v.AttributeDefinitionId) &&
                            filteredProductIdsQuery.Contains(v.ProductId) &&
                            v.ValueText != null)
                .GroupBy(v => new { v.AttributeDefinitionId, Value = v.ValueText! })
                .Select(g => new
                {
                    g.Key.AttributeDefinitionId,
                    g.Key.Value,
                    Count = g.Count()
                })
                .ToListAsync(cancellationToken);

            foreach (var group in selectAggs.GroupBy(x => x.AttributeDefinitionId))
            {
                selectFacetsByDefId[group.Key] = group
                    .Select(x => new DiscoveryFacetOptionSnapshot(x.Value, x.Count))
                    .OrderByDescending(o => o.Count)
                    .ThenBy(o => o.Value, StringComparer.OrdinalIgnoreCase)
                    .ToList();
            }
        }

        var multiSelectFacetsByDefId = new Dictionary<Guid, IReadOnlyList<DiscoveryFacetOptionSnapshot>>();
        if (multiSelectDefIds.Count > 0)
        {
            var distinctMultiIds = multiSelectDefIds.Distinct().ToArray();
            var multiRows = await dbContext.ProductAttributeValues
                .AsNoTracking()
                .Where(v => v.TenantId == tenantId &&
                            distinctMultiIds.Contains(v.AttributeDefinitionId) &&
                            filteredProductIdsQuery.Contains(v.ProductId) &&
                            v.ValueArrayJson != null)
                .Select(v => new { v.AttributeDefinitionId, ValueArrayJson = v.ValueArrayJson! })
                .ToListAsync(cancellationToken);

            foreach (var group in multiRows.GroupBy(x => x.AttributeDefinitionId))
            {
                var counts = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
                foreach (var row in group)
                {
                    var values = DeserializeStringList(row.ValueArrayJson);
                    foreach (var val in values.Distinct(StringComparer.OrdinalIgnoreCase))
                    {
                        counts[val] = counts.GetValueOrDefault(val) + 1;
                    }
                }

                multiSelectFacetsByDefId[group.Key] = counts
                    .Select(kvp => new DiscoveryFacetOptionSnapshot(kvp.Key, kvp.Value))
                    .OrderByDescending(o => o.Count)
                    .ThenBy(o => o.Value, StringComparer.OrdinalIgnoreCase)
                    .ToList();
            }
        }

        var result = new List<DiscoveryFacetSnapshot>(facetRequests.Count);
        foreach (var req in facetRequests)
        {
            if (string.Equals(req.AttributeKey, BuiltInPriceKey, StringComparison.OrdinalIgnoreCase))
            {
                result.Add(new DiscoveryFacetSnapshot(
                    req.FilterId,
                    req.AttributeKey,
                    [],
                    priceBounds?.Min,
                    priceBounds?.Max));
                continue;
            }

            if (string.Equals(req.AttributeKey, BuiltInCategoryKey, StringComparison.OrdinalIgnoreCase))
            {
                result.Add(new DiscoveryFacetSnapshot(
                    req.FilterId,
                    req.AttributeKey,
                    categoryOptions,
                    null,
                    null));
                continue;
            }

            if (!definitionsByNormalizedKey.TryGetValue(req.AttributeKey.Trim().ToUpperInvariant(), out var def))
            {
                result.Add(new DiscoveryFacetSnapshot(req.FilterId, req.AttributeKey, [], null, null));
                continue;
            }

            var dataType = string.IsNullOrWhiteSpace(req.DataType)
                ? MapDataType(def.DataType)
                : req.DataType.Trim().ToLowerInvariant();

            switch (dataType)
            {
                case "range":
                    var range = rangeFacetsByDefId.TryGetValue(def.Id, out var bounds)
                        ? bounds
                        : (Min: (decimal?)null, Max: (decimal?)null);
                    result.Add(new DiscoveryFacetSnapshot(req.FilterId, req.AttributeKey, [], range.Min, range.Max));
                    break;

                case "boolean":
                    result.Add(new DiscoveryFacetSnapshot(
                        req.FilterId,
                        req.AttributeKey,
                        boolFacetsByDefId.GetValueOrDefault(def.Id, []),
                        null,
                        null));
                    break;

                case "select":
                    result.Add(new DiscoveryFacetSnapshot(
                        req.FilterId,
                        req.AttributeKey,
                        selectFacetsByDefId.GetValueOrDefault(def.Id, []),
                        null,
                        null));
                    break;

                case "multi-select":
                    result.Add(new DiscoveryFacetSnapshot(
                        req.FilterId,
                        req.AttributeKey,
                        multiSelectFacetsByDefId.GetValueOrDefault(def.Id, []),
                        null,
                        null));
                    break;

                default:
                    result.Add(new DiscoveryFacetSnapshot(req.FilterId, req.AttributeKey, [], null, null));
                    break;
            }
        }

        return result;
    }

    private static IReadOnlyList<DiscoveryFacetSnapshot> BuildEmptyFacets(
        IReadOnlyList<DiscoveryFacetRequest> facetRequests) =>
        facetRequests
            .Select(req => new DiscoveryFacetSnapshot(req.FilterId, req.AttributeKey, [], null, null))
            .ToList();

    private static DiscoveryProductSnapshot MapProduct(
        Product product,
        IReadOnlyDictionary<Guid, string> categoriesById,
        IReadOnlyDictionary<Guid, AttributeDefinitionLookup> definitionsById)
    {
        var attributes = new List<DiscoveryProductAttributeSnapshot>(product.AttributeValues.Count);
        foreach (var value in product.AttributeValues)
        {
            if (!definitionsById.TryGetValue(value.AttributeDefinitionId, out var def))
            {
                continue;
            }

            attributes.Add(new DiscoveryProductAttributeSnapshot(
                def.Id,
                def.Key,
                def.DisplayName,
                MapDataType(def.DataType),
                def.Unit,
                value.ValueText,
                value.ValueNumber,
                value.ValueBoolean,
                string.IsNullOrWhiteSpace(value.ValueArrayJson)
                    ? null
                    : DeserializeStringList(value.ValueArrayJson)));
        }

        return new DiscoveryProductSnapshot(
            product.Id,
            product.CategoryId,
            categoriesById.GetValueOrDefault(product.CategoryId, string.Empty),
            product.Sku,
            product.Title,
            product.Slug,
            product.Description,
            product.Price,
            product.Currency,
            product.StockQuantity,
            DeserializeStringList(product.ImageUrlsJson),
            attributes,
            product.CreatedAtUtc,
            product.CompareAtPrice);
    }

    private static string MapDataType(CatalogAttributeDataType dataType) =>
        dataType switch
        {
            CatalogAttributeDataType.Select => "select",
            CatalogAttributeDataType.MultiSelect => "multi-select",
            CatalogAttributeDataType.Range => "range",
            CatalogAttributeDataType.Boolean => "boolean",
            CatalogAttributeDataType.Text => "text",
            _ => "text"
        };

    private static IReadOnlyList<string> DeserializeStringList(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return [];
        }

        try
        {
            return JsonSerializer.Deserialize<string[]>(json, JsonOptions) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }

    private static string EscapeLike(string value) =>
        value
            .Replace("\\", "\\\\", StringComparison.Ordinal)
            .Replace("%", "\\%", StringComparison.Ordinal)
            .Replace("_", "\\_", StringComparison.Ordinal)
            .Replace("[", "\\[", StringComparison.Ordinal);

    private static Expression<Func<T, bool>> CombineOr<T>(IReadOnlyList<Expression<Func<T, bool>>> predicates)
    {
        var parameter = Expression.Parameter(typeof(T), "x");
        Expression? body = null;

        foreach (var predicate in predicates)
        {
            var replacedBody = new ReplaceParameterVisitor(predicate.Parameters[0], parameter)
                .Visit(predicate.Body);

            body = body is null
                ? replacedBody
                : Expression.OrElse(body, replacedBody);
        }

        return Expression.Lambda<Func<T, bool>>(body!, parameter);
    }

    private sealed record CategoryLookup(Guid Id, string Slug, string NormalizedSlug);

    private sealed record AttributeDefinitionLookup(
        Guid Id,
        string Key,
        string NormalizedKey,
        string DisplayName,
        CatalogAttributeDataType DataType,
        string? Unit);

    private sealed class ReplaceParameterVisitor(
        ParameterExpression source,
        ParameterExpression target) : ExpressionVisitor
    {
        protected override Expression VisitParameter(ParameterExpression node) =>
            node == source ? target : base.VisitParameter(node);
    }
}
