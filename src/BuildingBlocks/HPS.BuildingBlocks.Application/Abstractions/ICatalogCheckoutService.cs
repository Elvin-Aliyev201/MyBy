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

public sealed record CheckoutVariantSnapshot(
    Guid VariantId,
    Guid ProductId,
    string Name,
    string Sku,
    decimal Price,
    int StockQuantity,
    bool IsActive);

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

    Task<IReadOnlyDictionary<Guid, CheckoutVariantSnapshot>> GetVariantsForCheckoutAsync(
        Guid tenantId,
        IReadOnlyCollection<Guid> variantIds,
        CancellationToken cancellationToken = default);

    Task<Result> ReserveStockAsync(
        Guid tenantId,
        IReadOnlyDictionary<Guid, int> productQuantities,
        CancellationToken cancellationToken = default);

    Task ReleaseStockAsync(
        Guid tenantId,
        IReadOnlyDictionary<Guid, int> productQuantities,
        CancellationToken cancellationToken = default);

    Task<Result> ReserveVariantStockAsync(
        Guid tenantId,
        IReadOnlyDictionary<Guid, int> variantQuantities,
        CancellationToken cancellationToken = default);

    Task ReleaseVariantStockAsync(
        Guid tenantId,
        IReadOnlyDictionary<Guid, int> variantQuantities,
        CancellationToken cancellationToken = default);
}
