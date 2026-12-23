using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.ProductVariants.Commands.DeleteProductVariant;

public sealed class DeleteProductVariantCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductRepository productRepository,
    IProductVariantRepository productVariantRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<DeleteProductVariantCommand>
{
    public async Task<Result> HandleAsync(
        DeleteProductVariantCommand command,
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

        var product = await productRepository.GetByIdAsNoTrackingAsync(command.ProductId, cancellationToken);
        if (product is null || product.TenantId != command.TenantId)
        {
            return CatalogErrors.ProductNotFound;
        }

        var variant = await productVariantRepository.GetByIdAsync(command.VariantId, cancellationToken);
        if (variant is null || variant.TenantId != command.TenantId || variant.ProductId != command.ProductId)
        {
            return CatalogErrors.VariantNotFound;
        }

        productVariantRepository.Remove(variant);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        return Result.Success();
    }
}
