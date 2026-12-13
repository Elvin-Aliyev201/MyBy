using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Common;

internal static class StorefrontReviewTargetHelper
{
    public readonly record struct ResolvedReviewTarget(Guid TenantId, Product Product);

    public static async Task<Result<ResolvedReviewTarget>> ResolveAsync(
        ITenantLookupService tenantLookupService,
        IStoreConfigReader storeConfigReader,
        ICategoryRepository categoryRepository,
        IProductRepository productRepository,
        string storeSlug,
        string productSlug,
        CancellationToken cancellationToken)
    {
        var normalizedStoreSlug = storeSlug.Trim().ToLowerInvariant();
        var tenant = await tenantLookupService.GetBySlugAsync(normalizedStoreSlug, cancellationToken);
        if (tenant is null || !tenant.IsActive)
        {
            return CatalogErrors.TenantNotFound;
        }

        var moduleState = await StorefrontModuleGuardHelper.GetModuleStateAsync(
            storeConfigReader,
            normalizedStoreSlug,
            cancellationToken);

        if (!moduleState.ProductsEnabled)
        {
            return CatalogErrors.ProductNotFound;
        }

        if (!moduleState.ReviewsEnabled)
        {
            return CatalogErrors.ReviewsModuleDisabled;
        }

        var normalizedProductSlug = productSlug.Trim().ToLowerInvariant();
        var product = await productRepository.GetBySlugAsync(
            tenant.Id,
            normalizedProductSlug,
            activeOnly: true,
            cancellationToken);
        if (product is null)
        {
            return CatalogErrors.ProductNotFound;
        }

        var activeCategories = await categoryRepository.GetActiveByTenantAsync(
            tenant.Id,
            cancellationToken);
        if (!activeCategories.Any(c => c.Id == product.CategoryId))
        {
            return CatalogErrors.ProductNotFound;
        }

        return new ResolvedReviewTarget(tenant.Id, product);
    }
}
