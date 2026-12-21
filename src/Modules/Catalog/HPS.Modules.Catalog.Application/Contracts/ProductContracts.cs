using System.Text.Json;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Application.Contracts;

public sealed record ProductAttributeInput(string Key, JsonElement Value);

public sealed record ProductAttributeValueResponse(
    Guid AttributeDefinitionId,
    string Key,
    string DisplayName,
    CatalogAttributeDataType DataType,
    string? Unit,
    string? ValueText,
    decimal? ValueNumber,
    bool? ValueBoolean,
    IReadOnlyList<string>? ValueArray);

public sealed record ProductResponse(
    Guid Id,
    Guid TenantId,
    Guid CategoryId,
    string Sku,
    string Title,
    string Slug,
    string? Description,
    decimal Price,
    decimal? CompareAtPrice,
    string Currency,
    int StockQuantity,
    ProductStatus Status,
    IReadOnlyList<string> ImageUrls,
    IReadOnlyList<ProductAttributeValueResponse> Attributes,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);

public sealed record PagedResponse<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PageSize,
    int TotalCount,
    int TotalPages);

public sealed record CreateProductCommand(
    Guid TenantId,
    Guid CategoryId,
    string Sku,
    string Title,
    string Slug,
    string? Description,
    decimal Price,
    string Currency,
    int StockQuantity,
    IReadOnlyList<string>? ImageUrls,
    IReadOnlyList<ProductAttributeInput> Attributes,
    ProductStatus Status = ProductStatus.Draft,
    decimal? CompareAtPrice = null) : ICommand<ProductResponse>;

public sealed record UpdateProductCommand(
    Guid TenantId,
    Guid ProductId,
    Guid CategoryId,
    string Sku,
    string Title,
    string Slug,
    string? Description,
    decimal Price,
    string Currency,
    int StockQuantity,
    IReadOnlyList<string>? ImageUrls,
    IReadOnlyList<ProductAttributeInput> Attributes,
    decimal? CompareAtPrice = null) : ICommand<ProductResponse>;

public sealed record ChangeProductStatusCommand(
    Guid TenantId,
    Guid ProductId,
    ProductStatus Status) : ICommand<ProductResponse>;

public sealed record DeleteProductCommand(
    Guid TenantId,
    Guid ProductId) : ICommand;

public sealed record GetProductsQuery(
    Guid TenantId,
    Guid? CategoryId = null,
    ProductStatus? Status = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 20) : IQuery<PagedResponse<ProductResponse>>;

public sealed record GetProductByIdQuery(
    Guid TenantId,
    Guid ProductId) : IQuery<ProductResponse>;

public sealed record GetStorefrontProductsQuery(
    string StoreSlug,
    string? CategorySlug = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 20) : IQuery<PagedResponse<ProductResponse>>;

public sealed record GetStorefrontProductBySlugQuery(
    string StoreSlug,
    string ProductSlug) : IQuery<ProductResponse>;
