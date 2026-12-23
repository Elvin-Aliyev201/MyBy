using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Products.Commands.UpdateProduct;

public sealed class UpdateProductCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICategoryRepository categoryRepository,
    IProductAttributeDefinitionRepository attributeDefinitionRepository,
    IProductRepository productRepository,
    IAttributeValueValidator attributeValueValidator,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<UpdateProductCommand, ProductResponse>
{
    public async Task<Result<ProductResponse>> HandleAsync(
        UpdateProductCommand command,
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

        var product = await productRepository.GetByIdWithAttributesAsync(
            command.TenantId,
            command.ProductId,
            cancellationToken);
        if (product is null)
        {
            return CatalogErrors.ProductNotFound;
        }

        var category = await categoryRepository.GetByIdAsNoTrackingAsync(
            command.CategoryId,
            cancellationToken);
        if (category is null || category.TenantId != command.TenantId)
        {
            return CatalogErrors.CategoryNotFound;
        }

        var normalizedSku = command.Sku.Trim();
        var skuExists = await productRepository.ExistsBySkuAsync(
            command.TenantId,
            normalizedSku,
            excludeProductId: command.ProductId,
            cancellationToken);
        if (skuExists)
        {
            return CatalogErrors.ProductSkuAlreadyExists;
        }

        var normalizedSlug = command.Slug.Trim().ToLowerInvariant();
        var slugExists = await productRepository.ExistsBySlugAsync(
            command.TenantId,
            normalizedSlug,
            excludeProductId: command.ProductId,
            cancellationToken);
        if (slugExists)
        {
            return CatalogErrors.ProductSlugAlreadyExists;
        }

        var definitions = await attributeDefinitionRepository.GetByTenantAsync(
            command.TenantId,
            cancellationToken);

        var attributeResult = attributeValueValidator.ValidateAndBuild(
            command.TenantId,
            product.Id,
            category.Slug,
            definitions,
            command.Attributes);
        if (attributeResult.IsFailure)
        {
            return Result.Failure<ProductResponse>(attributeResult.Errors);
        }

        var imageUrlsJson = CatalogJsonHelper.SerializeImageUrls(command.ImageUrls);
        product.UpdateDetails(
            command.CategoryId,
            normalizedSku,
            command.Title,
            normalizedSlug,
            command.Description,
            command.Price,
            command.Currency,
            command.StockQuantity,
            imageUrlsJson,
            command.CompareAtPrice);
        product.SetAttributeValues(attributeResult.Value);

        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        var definitionsById = definitions.ToDictionary(d => d.Id);
        return product.ToProductResponse(definitionsById);
    }
}
