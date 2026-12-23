using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Discovery.Application.Abstractions;
using HPS.Modules.Discovery.Application.Contracts;
using HPS.Modules.Discovery.Domain.Errors;

namespace HPS.Modules.Discovery.Application.Features.Search.Queries.ExecuteDiscoverySuggest;

public sealed class ExecuteDiscoverySuggestQueryHandler(
    IStoreConfigReader storeConfigReader,
    IDiscoveryConfigParser discoveryConfigParser,
    IDiscoveryCatalogReader discoveryCatalogReader,
    ICacheService cacheService)
    : IQueryHandler<ExecuteDiscoverySuggestQuery, DiscoverySuggestResponse>
{
    private static readonly TimeSpan SuggestCacheDuration = TimeSpan.FromMinutes(2);
    public async Task<Result<DiscoverySuggestResponse>> HandleAsync(
        ExecuteDiscoverySuggestQuery query,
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

        if (!config.Modules.Search)
        {
            return DiscoveryErrors.SearchModuleDisabled;
        }

        var trimmedTerm = query.Term?.Trim() ?? string.Empty;
        if (trimmedTerm.Length < 2)
        {
            return new DiscoverySuggestResponse([], [], []);
        }

        var clampedLimit = Math.Clamp(query.Limit, 1, 10);
        var normalizedTerm = trimmedTerm.ToLowerInvariant();
        var catalogVersion = await cacheService.GetNamespaceVersionAsync(
            CacheKeys.CatalogNamespace(snapshot.TenantId),
            cancellationToken);
        var cacheKey = CacheKeys.DiscoverySuggest(
            snapshot.TenantId,
            snapshot.VersionNumber,
            catalogVersion,
            normalizedTerm,
            clampedLimit);

        var response = await cacheService.GetOrCreateAsync(
            cacheKey,
            async ct =>
            {
                var result = await discoveryCatalogReader.SuggestAsync(
                    snapshot.TenantId,
                    trimmedTerm,
                    clampedLimit,
                    ct);

                var products = result.Products
                    .Select(p => new DiscoverySuggestProductResponse(
                        p.Id,
                        p.Title,
                        p.Slug,
                        p.Sku,
                        p.Price,
                        p.CompareAtPrice,
                        p.Currency,
                        p.ThumbnailUrl,
                        p.CategorySlug,
                        p.StockQuantity))
                    .ToList();

                var categories = result.Categories
                    .Select(c => new DiscoverySuggestCategoryResponse(c.Id, c.Name, c.Slug))
                    .ToList();

                var brands = result.Brands
                    .Select(b => new DiscoverySuggestBrandResponse(b.Id, b.Name, b.Slug, b.LogoUrl))
                    .ToList();

                return new DiscoverySuggestResponse(products, categories, brands);
            },
            SuggestCacheDuration,
            cancellationToken);

        return response;
    }
}
