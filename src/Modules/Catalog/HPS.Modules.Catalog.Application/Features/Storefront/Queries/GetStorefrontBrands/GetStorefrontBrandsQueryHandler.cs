using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Queries.GetStorefrontBrands;

public sealed class GetStorefrontBrandsQueryHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    IBrandRepository brandRepository,
    ICacheService cacheService)
    : IQueryHandler<GetStorefrontBrandsQuery, IReadOnlyList<BrandResponse>>
{
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(5);

    public async Task<Result<IReadOnlyList<BrandResponse>>> HandleAsync(
        GetStorefrontBrandsQuery query,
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

        if (!moduleState.BrandsEnabled)
        {
            return CatalogErrors.BrandsModuleDisabled;
        }

        var catalogVersion = await cacheService.GetNamespaceVersionAsync(
            CacheKeys.CatalogNamespace(tenant.Id),
            cancellationToken);
        var cacheKey = CacheKeys.StorefrontBrands(tenant.Id, catalogVersion);

        var response = await cacheService.GetOrCreateAsync(
            cacheKey,
            async ct =>
            {
                var brands = await brandRepository.GetActiveByTenantAsync(tenant.Id, ct);
                return brands
                    .OrderBy(b => b.SortOrder)
                    .ThenBy(b => b.Name, StringComparer.OrdinalIgnoreCase)
                    .Select(b => b.ToBrandResponse())
                    .ToList();
            },
            CacheDuration,
            cancellationToken);

        return response;
    }
}
