using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Application.Features.Products.Common;

namespace HPS.Modules.Catalog.Application.Features.Products.Queries.ExportProductsCsv;

public sealed class ExportProductsCsvQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICategoryRepository categoryRepository,
    IProductRepository productRepository)
    : IQueryHandler<ExportProductsCsvQuery, byte[]>
{
    public async Task<Result<byte[]>> HandleAsync(
        ExportProductsCsvQuery query,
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

        var categories = await categoryRepository.GetByTenantAsync(query.TenantId, cancellationToken);
        var categorySlugsById = categories.ToDictionary(c => c.Id, c => c.Slug);

        var products = await productRepository.GetAllByTenantAsNoTrackingAsync(query.TenantId, cancellationToken);

        return ProductCsvHelper.BuildCsvBytes(products, categorySlugsById);
    }
}
