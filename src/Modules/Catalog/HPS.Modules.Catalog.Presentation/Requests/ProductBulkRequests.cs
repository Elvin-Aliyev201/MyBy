using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Presentation.Requests;

public sealed record BulkProductActionRequest(
    IReadOnlyList<Guid> ProductIds,
    string Action,
    ProductStatus? Status = null,
    decimal? Percent = null,
    Guid? CategoryId = null,
    int? StockQuantity = null,
    int? StockDelta = null);

public sealed record ImportProductsCsvRequest(
    string CsvContent,
    bool UpdateExistingBySku = false);
