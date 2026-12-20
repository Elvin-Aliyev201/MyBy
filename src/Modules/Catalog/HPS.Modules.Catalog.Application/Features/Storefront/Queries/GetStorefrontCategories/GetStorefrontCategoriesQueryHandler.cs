using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Queries.GetStorefrontCategories;

public sealed class GetStorefrontCategoriesQueryHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    ICategoryRepository categoryRepository,
    ICacheService cacheService)
    : IQueryHandler<GetStorefrontCategoriesQuery, IReadOnlyList<CategoryResponse>>
{
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(5);

    public async Task<Result<IReadOnlyList<CategoryResponse>>> HandleAsync(
        GetStorefrontCategoriesQuery query,
        CancellationToken cancellationToken)
    {
        var normalizedStoreSlug = query.StoreSlug.Trim().ToLowerInvariant();
        var tenant = await tenantLookupService.GetBySlugAsync(normalizedStoreSlug, cancellationToken);
        if (tenant is null || !tenant.IsActive)
        {
            return CatalogErrors.TenantNotFound;
        }

        var moduleState = await StorefrontModuleGuardHelper.GetModuleStateAsync(
            storeConfigReader,
            normalizedStoreSlug,
            cancellationToken);

        if (!moduleState.CategoriesEnabled)
        {
            return CatalogErrors.CategoriesModuleDisabled;
        }

        var catalogVersion = await cacheService.GetNamespaceVersionAsync(
            CacheKeys.CatalogNamespace(tenant.Id),
            cancellationToken);
        var cacheKey = CacheKeys.StorefrontCategories(tenant.Id, catalogVersion);

        var response = await cacheService.GetOrCreateAsync(
            cacheKey,
            async ct =>
            {
                var categories = await categoryRepository.GetActiveByTenantAsync(tenant.Id, ct);
                return categories
                    .OrderBy(c => c.SortOrder)
                    .ThenBy(c => c.DisplayName, StringComparer.OrdinalIgnoreCase)
                    .Select(c => c.ToCategoryResponse())
                    .ToList();
            },
            CacheDuration,
            cancellationToken);

        return response;
    }
}
