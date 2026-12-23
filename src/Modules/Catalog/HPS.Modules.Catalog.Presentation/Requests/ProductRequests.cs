using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Presentation.Requests;

public sealed record CreateProductRequest(
    Guid CategoryId,
    string Sku,
    string Title,
    string Slug,
    string? Description,
    decimal Price,
    string Currency,
    int StockQuantity,
    IReadOnlyList<string>? ImageUrls,
    IReadOnlyList<ProductAttributeInput>? Attributes,
    ProductStatus Status = ProductStatus.Draft,
    decimal? CompareAtPrice = null);

public sealed record UpdateProductRequest(
    Guid CategoryId,
    string Sku,
    string Title,
    string Slug,
    string? Description,
    decimal Price,
    string Currency,
    int StockQuantity,
    IReadOnlyList<string>? ImageUrls,
    IReadOnlyList<ProductAttributeInput>? Attributes,
    decimal? CompareAtPrice = null);

public sealed record ChangeProductStatusRequest(ProductStatus Status);
