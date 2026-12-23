using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Reviews.Commands.SetProductReviewApproval;

public sealed class SetProductReviewApprovalCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductReviewRepository productReviewRepository,
    IProductRepository productRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<SetProductReviewApprovalCommand, ProductReviewDto>
{
    public async Task<Result<ProductReviewDto>> HandleAsync(
        SetProductReviewApprovalCommand command,
        CancellationToken cancellationToken)
    {
        var tenantResult = await CatalogTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            command.TenantId,
            cancellationToken,
            TenantPermissions.CatalogManage);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var review = await productReviewRepository.GetByIdForTenantAsync(
            command.TenantId,
            command.ReviewId,
            cancellationToken);
        if (review is null)
        {
            return CatalogErrors.ReviewNotFound;
        }

        review.SetApproval(command.IsApproved);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        var product = await productRepository.GetByIdAsNoTrackingAsync(review.ProductId, cancellationToken);
        return review.ToProductReviewDto(product?.Title ?? string.Empty);
    }
}
