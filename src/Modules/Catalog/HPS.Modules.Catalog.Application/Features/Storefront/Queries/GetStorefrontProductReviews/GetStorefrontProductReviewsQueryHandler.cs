using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Queries.GetStorefrontProductReviews;

public sealed class GetStorefrontProductReviewsQueryHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    ICategoryRepository categoryRepository,
    IProductRepository productRepository,
    IProductReviewRepository productReviewRepository)
    : IQueryHandler<GetStorefrontProductReviewsQuery, ProductReviewsSummaryDto>
{
    public async Task<Result<ProductReviewsSummaryDto>> HandleAsync(
        GetStorefrontProductReviewsQuery query,
        CancellationToken cancellationToken)
    {
        var targetResult = await StorefrontReviewTargetHelper.ResolveAsync(
            tenantLookupService,
            storeConfigReader,
            categoryRepository,
            productRepository,
            query.StoreSlug,
            query.ProductSlug,
            cancellationToken);

        if (targetResult.IsFailure)
        {
            return targetResult.Error;
        }

        var target = targetResult.Value;
        var reviews = await productReviewRepository.GetApprovedByProductAsync(
            target.TenantId,
            target.Product.Id,
            cancellationToken);

        var items = reviews
            .Select(r => r.ToProductReviewDto(target.Product.Title))
            .ToList();

        var totalCount = items.Count;
        var averageRating = totalCount == 0
            ? 0d
            : Math.Round(items.Average(r => (double)r.Rating), 2);

        return new ProductReviewsSummaryDto(averageRating, totalCount, items);
    }
}
