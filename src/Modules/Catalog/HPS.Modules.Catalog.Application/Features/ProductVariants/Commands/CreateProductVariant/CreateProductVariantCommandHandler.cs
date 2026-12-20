using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.ProductVariants.Commands.CreateProductVariant;

public sealed class CreateProductVariantCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductRepository productRepository,
    IProductVariantRepository productVariantRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<CreateProductVariantCommand, ProductVariantResponse>
{
    public async Task<Result<ProductVariantResponse>> HandleAsync(
        CreateProductVariantCommand command,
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

        var skuExists = await productVariantRepository.ExistsBySkuAsync(
            command.TenantId,
            command.Sku,
            excludeVariantId: null,
            cancellationToken);
        if (skuExists)
        {
            return CatalogErrors.VariantSkuAlreadyExists;
        }

        var optionsJson = CatalogJsonHelper.SerializeVariantOptions(command.Options);
        var variant = ProductVariant.Create(
            command.TenantId,
            command.ProductId,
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

        productVariantRepository.Add(variant);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        return variant.ToProductVariantResponse();
    }
}
