using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Catalog.Application.Contracts;

public sealed record ProductVariantResponse(
    Guid Id,
    Guid TenantId,
    Guid ProductId,
    string Sku,
    string Name,
    IReadOnlyDictionary<string, string> Options,
    decimal Price,
    decimal? CompareAtPrice,
    int StockQuantity,
    bool IsActive,
    int SortOrder,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc,
    string? SwatchHex = null,
    string? ImageUrl = null,
    decimal? CostPrice = null);

public sealed record CreateProductVariantCommand(
    Guid TenantId,
    Guid ProductId,
    string Sku,
    string Name,
    IReadOnlyDictionary<string, string>? Options,
    decimal Price,
    decimal? CompareAtPrice,
    int StockQuantity,
    bool IsActive = true,
    int SortOrder = 0,
    string? SwatchHex = null,
    string? ImageUrl = null,
    decimal? CostPrice = null) : ICommand<ProductVariantResponse>;

public sealed record UpdateProductVariantCommand(
    Guid TenantId,
    Guid ProductId,
    Guid VariantId,
    string Sku,
    string Name,
    IReadOnlyDictionary<string, string>? Options,
    decimal Price,
    decimal? CompareAtPrice,
    int StockQuantity,
    bool IsActive,
    int SortOrder,
    string? SwatchHex = null,
    string? ImageUrl = null,
    decimal? CostPrice = null) : ICommand<ProductVariantResponse>;

public sealed record DeleteProductVariantCommand(
    Guid TenantId,
    Guid ProductId,
    Guid VariantId) : ICommand;

public sealed record GetProductVariantsQuery(
    Guid TenantId,
    Guid ProductId) : IQuery<IReadOnlyList<ProductVariantResponse>>;

public sealed record GetStorefrontProductVariantsQuery(
    string StoreSlug,
    string ProductSlug) : IQuery<IReadOnlyList<ProductVariantResponse>>;
