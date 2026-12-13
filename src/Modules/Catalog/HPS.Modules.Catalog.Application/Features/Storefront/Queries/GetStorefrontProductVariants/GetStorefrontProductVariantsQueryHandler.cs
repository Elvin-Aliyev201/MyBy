using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Queries.GetStorefrontProductVariants;

public sealed class GetStorefrontProductVariantsQueryHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    ICategoryRepository categoryRepository,
    IProductRepository productRepository,
    IProductVariantRepository productVariantRepository)
    : IQueryHandler<GetStorefrontProductVariantsQuery, IReadOnlyList<ProductVariantResponse>>
{
    public async Task<Result<IReadOnlyList<ProductVariantResponse>>> HandleAsync(
        GetStorefrontProductVariantsQuery query,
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

        if (!moduleState.ProductsEnabled)
        {
            return CatalogErrors.ProductsModuleDisabled;
        }

        if (!moduleState.VariantsEnabled)
        {
            return CatalogErrors.VariantsModuleDisabled;
        }

        var normalizedProductSlug = query.ProductSlug.Trim().ToLowerInvariant();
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

        var variants = await productVariantRepository.GetActiveByProductAsync(
            tenant.Id,
            product.Id,
            cancellationToken);

        return variants
            .OrderBy(v => v.SortOrder)
            .ThenBy(v => v.Name, StringComparer.OrdinalIgnoreCase)
            .Select(v => v.ToProductVariantResponse())
            .ToList();
    }
}
