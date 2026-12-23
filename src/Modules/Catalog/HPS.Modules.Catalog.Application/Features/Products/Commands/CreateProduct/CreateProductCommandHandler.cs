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

namespace HPS.Modules.Catalog.Application.Features.Products.Commands.CreateProduct;

public sealed class CreateProductCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICategoryRepository categoryRepository,
    IProductAttributeDefinitionRepository attributeDefinitionRepository,
    IProductRepository productRepository,
    IAttributeValueValidator attributeValueValidator,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<CreateProductCommand, ProductResponse>
{
    public async Task<Result<ProductResponse>> HandleAsync(
        CreateProductCommand command,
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
            excludeProductId: null,
            cancellationToken);
        if (skuExists)
        {
            return CatalogErrors.ProductSkuAlreadyExists;
        }

        var normalizedSlug = command.Slug.Trim().ToLowerInvariant();
        var slugExists = await productRepository.ExistsBySlugAsync(
            command.TenantId,
            normalizedSlug,
            excludeProductId: null,
            cancellationToken);
        if (slugExists)
        {
            return CatalogErrors.ProductSlugAlreadyExists;
        }

        var imageUrlsJson = CatalogJsonHelper.SerializeImageUrls(command.ImageUrls);
        var product = Product.Create(
            command.TenantId,
            command.CategoryId,
            normalizedSku,
            command.Title,
            normalizedSlug,
            command.Description,
            command.Price,
            command.Currency,
            command.StockQuantity,
            imageUrlsJson,
            command.Status,
            command.CompareAtPrice);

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

        product.SetAttributeValues(attributeResult.Value);
        productRepository.Add(product);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        var definitionsById = definitions.ToDictionary(d => d.Id);
        return product.ToProductResponse(definitionsById);
    }
}
