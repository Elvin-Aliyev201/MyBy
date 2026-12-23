namespace HPS.Modules.Catalog.Presentation.Requests;

public sealed record CreateProductVariantRequest(
    string Sku,
    string Name,
    IReadOnlyDictionary<string, string>? Options,
    decimal Price,
    decimal? CompareAtPrice = null,
    int StockQuantity = 0,
    bool IsActive = true,
    int SortOrder = 0,
    string? SwatchHex = null,
    string? ImageUrl = null,
    decimal? CostPrice = null);

public sealed record UpdateProductVariantRequest(
    string Sku,
    string Name,
    IReadOnlyDictionary<string, string>? Options,
    decimal Price,
    decimal? CompareAtPrice = null,
    int StockQuantity = 0,
    bool IsActive = true,
    int SortOrder = 0,
    string? SwatchHex = null,
    string? ImageUrl = null,
    decimal? CostPrice = null);
