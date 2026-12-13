using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Queries.GetStorefrontProductBySlug;

public sealed class GetStorefrontProductBySlugQueryHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    ICategoryRepository categoryRepository,
    IProductAttributeDefinitionRepository attributeDefinitionRepository,
    IProductRepository productRepository)
    : IQueryHandler<GetStorefrontProductBySlugQuery, ProductResponse>
{
    public async Task<Result<ProductResponse>> HandleAsync(
        GetStorefrontProductBySlugQuery query,
        CancellationToken cancellationToken)
    {
        var normalizedStoreSlug = query.StoreSlug.Trim().ToLowerInvariant();
        var tenant = await tenantLookupService.GetBySlugAsync(normalizedStoreSlug, cancellationToken);
        if (tenant is null || !tenant.IsActive)
        {
            return CatalogErrors.TenantNotFound;
        }

        if (!await StorefrontModuleGuardHelper.IsProductsModuleEnabledAsync(
            storeConfigReader,
            normalizedStoreSlug,
            cancellationToken))
        {
            return CatalogErrors.ProductsModuleDisabled;
        }

        var normalizedProductSlug = query.ProductSlug.Trim().ToLowerInvariant();
        var product = await productRepository.GetBySlugWithAttributesAsync(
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

        var definitions = await attributeDefinitionRepository.GetByTenantAsync(
            tenant.Id,
            cancellationToken);

        return product.ToProductResponse(definitions.ToDictionary(d => d.Id));
    }
}
