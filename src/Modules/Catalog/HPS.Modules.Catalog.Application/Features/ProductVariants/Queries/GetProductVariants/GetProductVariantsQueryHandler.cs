using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.ProductVariants.Queries.GetProductVariants;

public sealed class GetProductVariantsQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductRepository productRepository,
    IProductVariantRepository productVariantRepository)
    : IQueryHandler<GetProductVariantsQuery, IReadOnlyList<ProductVariantResponse>>
{
    public async Task<Result<IReadOnlyList<ProductVariantResponse>>> HandleAsync(
        GetProductVariantsQuery query,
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

        var product = await productRepository.GetByIdAsNoTrackingAsync(query.ProductId, cancellationToken);
        if (product is null || product.TenantId != query.TenantId)
        {
            return CatalogErrors.ProductNotFound;
        }

        var variants = await productVariantRepository.GetByProductAsync(
            query.TenantId,
            query.ProductId,
            cancellationToken);

        return variants
            .OrderBy(v => v.SortOrder)
            .ThenBy(v => v.Name, StringComparer.OrdinalIgnoreCase)
            .Select(v => v.ToProductVariantResponse())
            .ToList();
    }
}
