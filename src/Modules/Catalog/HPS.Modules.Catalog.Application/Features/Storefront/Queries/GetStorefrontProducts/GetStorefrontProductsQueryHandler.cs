using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Enums;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Queries.GetStorefrontProducts;

public sealed class GetStorefrontProductsQueryHandler(
    ITenantLookupService tenantLookupService,
    ICategoryRepository categoryRepository,
    IProductAttributeDefinitionRepository attributeDefinitionRepository,
    IProductRepository productRepository)
    : IQueryHandler<GetStorefrontProductsQuery, PagedResponse<ProductResponse>>
{
    public async Task<Result<PagedResponse<ProductResponse>>> HandleAsync(
        GetStorefrontProductsQuery query,
        CancellationToken cancellationToken)
    {
        var normalizedStoreSlug = query.StoreSlug.Trim().ToLowerInvariant();
        var tenant = await tenantLookupService.GetBySlugAsync(normalizedStoreSlug, cancellationToken);
        if (tenant is null || !tenant.IsActive)
        {
            return CatalogErrors.TenantNotFound;
        }

        Guid? categoryId = null;
        if (!string.IsNullOrWhiteSpace(query.CategorySlug))
        {
            var normalizedCategorySlug = query.CategorySlug.Trim().ToLowerInvariant();
            var category = await categoryRepository.GetBySlugAsync(
                tenant.Id,
                normalizedCategorySlug,
                cancellationToken);

            if (category is null || !category.IsActive)
            {
                return new PagedResponse<ProductResponse>(
                    [],
                    query.Page,
                    query.PageSize,
                    0,
                    0);
            }

            categoryId = category.Id;
        }

        var (items, totalCount) = await productRepository.GetPagedAsync(
            tenant.Id,
            categoryId,
            ProductStatus.Active,
            query.Search,
            query.Page,
            query.PageSize,
            cancellationToken);

        var definitions = await attributeDefinitionRepository.GetByTenantAsync(
            tenant.Id,
            cancellationToken);

        return items.ToPagedProductResponse(definitions, query.Page, query.PageSize, totalCount);
    }
}
