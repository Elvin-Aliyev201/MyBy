using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Reviews.Queries.GetTenantReviews;

public sealed class GetTenantReviewsQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductReviewRepository productReviewRepository)
    : IQueryHandler<GetTenantReviewsQuery, IReadOnlyList<ProductReviewDto>>
{
    public async Task<Result<IReadOnlyList<ProductReviewDto>>> HandleAsync(
        GetTenantReviewsQuery query,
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

        var reviews = await productReviewRepository.GetByTenantWithProductTitleAsync(
            query.TenantId,
            cancellationToken);

        return Result.Success(reviews);
    }
}
