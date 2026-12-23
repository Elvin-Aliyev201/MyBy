using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Brands.Queries.GetBrands;

public sealed class GetBrandsQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IBrandRepository brandRepository)
    : IQueryHandler<GetBrandsQuery, IReadOnlyList<BrandResponse>>
{
    public async Task<Result<IReadOnlyList<BrandResponse>>> HandleAsync(
        GetBrandsQuery query,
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

        var brands = await brandRepository.GetByTenantAsync(query.TenantId, cancellationToken);

        return brands
            .OrderBy(b => b.SortOrder)
            .ThenBy(b => b.Name, StringComparer.OrdinalIgnoreCase)
            .Select(b => b.ToBrandResponse())
            .ToList();
    }
}
