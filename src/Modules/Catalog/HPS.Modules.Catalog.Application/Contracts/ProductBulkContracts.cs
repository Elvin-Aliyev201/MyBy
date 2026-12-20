using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Application.Contracts;

public sealed record BulkProductActionResponse(
    int UpdatedCount,
    IReadOnlyList<Guid> UpdatedIds);

public sealed record ProductCsvImportResponse(
    int CreatedCount,
    int UpdatedCount,
    int SkippedCount,
    IReadOnlyList<string> Errors);

public sealed record BulkProductActionCommand(
    Guid TenantId,
    IReadOnlyList<Guid> ProductIds,
    string Action,
    ProductStatus? Status,
    decimal? Percent,
    Guid? CategoryId,
    int? StockQuantity,
    int? StockDelta) : ICommand<BulkProductActionResponse>;

public sealed record ExportProductsCsvQuery(Guid TenantId) : IQuery<byte[]>;

public sealed record ImportProductsCsvCommand(
    Guid TenantId,
    string CsvContent,
    bool UpdateExistingBySku) : ICommand<ProductCsvImportResponse>;
