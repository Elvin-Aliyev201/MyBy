using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Entities;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Commands.SubmitStorefrontProductReview;

public sealed class SubmitStorefrontProductReviewCommandHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    ICategoryRepository categoryRepository,
    IProductRepository productRepository,
    IProductReviewRepository productReviewRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<SubmitStorefrontProductReviewCommand, ProductReviewDto>
{
    public async Task<Result<ProductReviewDto>> HandleAsync(
        SubmitStorefrontProductReviewCommand command,
        CancellationToken cancellationToken)
    {
        var targetResult = await StorefrontReviewTargetHelper.ResolveAsync(
            tenantLookupService,
            storeConfigReader,
            categoryRepository,
            productRepository,
            command.StoreSlug,
            command.ProductSlug,
            cancellationToken);

        if (targetResult.IsFailure)
        {
            return targetResult.Error;
        }

        var target = targetResult.Value;
        var review = ProductReview.Create(
            target.TenantId,
            target.Product.Id,
            command.AuthorName,
            command.Rating,
            command.Title,
            command.Comment,
            isApproved: true);

        productReviewRepository.Add(review);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(target.TenantId), cancellationToken);

        return review.ToProductReviewDto(target.Product.Title);
    }
}
