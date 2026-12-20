using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Domain.Entities;

namespace HPS.Modules.Catalog.Application.Features.Common;

internal static class CatalogMappingExtensions
{
    public static CategoryResponse ToCategoryResponse(this Category category)
    {
        return new CategoryResponse(
            category.Id,
            category.TenantId,
            category.ParentId,
            category.Slug,
            category.DisplayName,
            category.SortOrder,
            category.IsActive,
            category.CreatedAtUtc,
            category.UpdatedAtUtc);
    }

    public static BrandResponse ToBrandResponse(this Brand brand)
    {
        return new BrandResponse(
            brand.Id,
            brand.TenantId,
            brand.Name,
            brand.Slug,
            brand.LogoUrl,
            brand.IsActive,
            brand.SortOrder,
            brand.CreatedAtUtc,
            brand.UpdatedAtUtc);
    }

    public static AttributeDefinitionResponse ToAttributeDefinitionResponse(this ProductAttributeDefinition definition)
    {
        var options = CatalogJsonHelper.Deserialize<IReadOnlyList<AttributeOptionDto>>(definition.OptionsJson);
        var rangeBounds = CatalogJsonHelper.Deserialize<RangeBoundsDto>(definition.RangeBoundsJson);
        var categoryScope = CatalogJsonHelper.Deserialize<IReadOnlyList<string>>(definition.CategoryScopeJson);

        return new AttributeDefinitionResponse(
            definition.Id,
            definition.TenantId,
            definition.Key,
            definition.DisplayName,
            definition.DataType,
            definition.Unit,
            options,
            rangeBounds,
            categoryScope,
            definition.IsFilterable,
            definition.IsSearchable,
            definition.IsRequired,
            definition.CreatedAtUtc,
            definition.UpdatedAtUtc);
    }

    public static ProductResponse ToProductResponse(
        this Product product,
        IReadOnlyDictionary<Guid, ProductAttributeDefinition> definitionsById)
    {
        var imageUrls = CatalogJsonHelper.Deserialize<IReadOnlyList<string>>(product.ImageUrlsJson) ?? [];
        var attributes = new List<ProductAttributeValueResponse>(product.AttributeValues.Count);

        foreach (var attributeValue in product.AttributeValues)
        {
            if (!definitionsById.TryGetValue(attributeValue.AttributeDefinitionId, out var definition))
            {
                continue;
            }

            var valueArray = attributeValue.ValueArrayJson is null
                ? null
                : CatalogJsonHelper.Deserialize<IReadOnlyList<string>>(attributeValue.ValueArrayJson);

            attributes.Add(new ProductAttributeValueResponse(
                attributeValue.AttributeDefinitionId,
                definition.Key,
                definition.DisplayName,
                definition.DataType,
                definition.Unit,
                attributeValue.ValueText,
                attributeValue.ValueNumber,
                attributeValue.ValueBoolean,
                valueArray));
        }

        return new ProductResponse(
            product.Id,
            product.TenantId,
            product.CategoryId,
            product.Sku,
            product.Title,
            product.Slug,
            product.Description,
            product.Price,
            product.CompareAtPrice,
            product.Currency,
            product.StockQuantity,
            product.Status,
            imageUrls,
            attributes,
            product.CreatedAtUtc,
            product.UpdatedAtUtc);
    }

    public static PagedResponse<ProductResponse> ToPagedProductResponse(
        this IReadOnlyList<Product> items,
        IReadOnlyList<ProductAttributeDefinition> definitions,
        int page,
        int pageSize,
        int totalCount)
    {
        var definitionsById = definitions.ToDictionary(d => d.Id);
        var mapped = items.Select(p => p.ToProductResponse(definitionsById)).ToList();
        var totalPages = totalCount == 0 ? 0 : (int)Math.Ceiling(totalCount / (double)pageSize);

        return new PagedResponse<ProductResponse>(
            mapped,
            page,
            pageSize,
            totalCount,
            totalPages);
    }

    public static ProductReviewDto ToProductReviewDto(
        this ProductReview review,
        string productTitle)
    {
        return new ProductReviewDto(
            review.Id,
            review.ProductId,
            productTitle,
            review.AuthorName,
            review.Rating,
            review.Title,
            review.Comment,
            review.IsApproved,
            review.CreatedAtUtc);
    }

    public static ProductVariantResponse ToProductVariantResponse(this ProductVariant variant)
    {
        var options = CatalogJsonHelper.DeserializeVariantOptions(variant.OptionsJson);

        return new ProductVariantResponse(
            variant.Id,
            variant.TenantId,
            variant.ProductId,
            variant.Sku,
            variant.Name,
            options,
            variant.Price,
            variant.CompareAtPrice,
            variant.StockQuantity,
            variant.IsActive,
            variant.SortOrder,
            variant.CreatedAtUtc,
            variant.UpdatedAtUtc,
            variant.SwatchHex,
            variant.ImageUrl,
            variant.CostPrice);
    }
}
