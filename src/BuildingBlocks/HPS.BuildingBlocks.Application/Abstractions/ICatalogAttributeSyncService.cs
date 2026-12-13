using HPS.BuildingBlocks.Domain.Results;

namespace HPS.BuildingBlocks.Application.Abstractions;

public sealed record CatalogAttributeSyncItem(
    string Key,
    string DisplayName,
    string DataType,
    string? Unit,
    string? OptionsJson,
    string? RangeBoundsJson,
    string? CategoryScopeJson,
    bool IsFilterable,
    bool IsSearchable,
    bool IsRequired);

public interface ICatalogAttributeSyncService
{
    Task<Result> ValidateSafeSyncAsync(
        Guid tenantId,
        IReadOnlyList<CatalogAttributeSyncItem> attributes,
        CancellationToken cancellationToken = default);

    Task SyncAttributesAsync(
        Guid tenantId,
        IReadOnlyList<CatalogAttributeSyncItem> attributes,
        CancellationToken cancellationToken = default);
}
