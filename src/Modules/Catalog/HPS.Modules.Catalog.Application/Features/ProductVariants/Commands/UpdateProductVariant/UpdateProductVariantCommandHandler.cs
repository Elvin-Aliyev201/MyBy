using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.ProductVariants.Commands.UpdateProductVariant;

public sealed class UpdateProductVariantCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductRepository productRepository,
    IProductVariantRepository productVariantRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<UpdateProductVariantCommand, ProductVariantResponse>
{
    public async Task<Result<ProductVariantResponse>> HandleAsync(
        UpdateProductVariantCommand command,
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

        var skuExists = await productVariantRepository.ExistsBySkuAsync(
            command.TenantId,
            command.Sku,
            excludeVariantId: command.VariantId,
            cancellationToken);
        if (skuExists)
        {
            return CatalogErrors.VariantSkuAlreadyExists;
        }

        var optionsJson = CatalogJsonHelper.SerializeVariantOptions(command.Options);
        variant.Update(
            command.Sku,
            command.Name,
            optionsJson,
            command.Price,
            command.CompareAtPrice,
            command.StockQuantity,
            command.IsActive,
            command.SortOrder,
            command.SwatchHex,
            command.ImageUrl,
            command.CostPrice);

        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        return variant.ToProductVariantResponse();
    }
}
