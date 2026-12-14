using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Products.Queries.GetProducts;

public sealed class GetProductsQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductAttributeDefinitionRepository attributeDefinitionRepository,
    IProductRepository productRepository)
    : IQueryHandler<GetProductsQuery, PagedResponse<ProductResponse>>
{
    public async Task<Result<PagedResponse<ProductResponse>>> HandleAsync(
        GetProductsQuery query,
        CancellationToken cancellationToken)
    {
        var tenantResult = await CatalogTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            query.TenantId,
            cancellationToken,
            TenantPermissions.CatalogRead);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var (items, totalCount) = await productRepository.GetPagedAsync(
            query.TenantId,
            query.CategoryId,
            query.Status,
            query.Search,
            query.Page,
            query.PageSize,
            cancellationToken);

        var definitions = await attributeDefinitionRepository.GetByTenantAsync(
            query.TenantId,
            cancellationToken);

        return items.ToPagedProductResponse(definitions, query.Page, query.PageSize, totalCount);
    }
}
