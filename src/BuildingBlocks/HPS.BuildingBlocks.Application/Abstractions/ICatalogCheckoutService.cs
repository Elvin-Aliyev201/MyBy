using HPS.BuildingBlocks.Domain.Results;

namespace HPS.BuildingBlocks.Application.Abstractions;

public sealed record CheckoutProductSnapshot(
    Guid Id,
    Guid TenantId,
    string Sku,
    string Title,
    decimal Price,
    string Currency,
    int StockQuantity,
    bool IsActive,
    string AttributesSnapshotJson);

public interface ICatalogCheckoutService
{
    Task<CheckoutProductSnapshot?> GetProductForCheckoutAsync(
        Guid tenantId,
        Guid productId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyDictionary<Guid, CheckoutProductSnapshot>> GetProductsForCheckoutAsync(
        Guid tenantId,
        IReadOnlyCollection<Guid> productIds,
        CancellationToken cancellationToken = default);

    Task<Result> ReserveStockAsync(
        Guid tenantId,
        IReadOnlyDictionary<Guid, int> productQuantities,
        CancellationToken cancellationToken = default);

    Task ReleaseStockAsync(
        Guid tenantId,
        IReadOnlyDictionary<Guid, int> productQuantities,
        CancellationToken cancellationToken = default);
}
