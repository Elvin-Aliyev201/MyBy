using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Application.Abstractions;

public interface IProductRepository : IRepository<Product>
{
    Task<Product?> GetByIdWithAttributesAsync(Guid tenantId, Guid productId, CancellationToken cancellationToken = default);
    Task<Product?> GetByIdWithAttributesAsNoTrackingAsync(Guid tenantId, Guid productId, CancellationToken cancellationToken = default);
    Task<Product?> GetBySlugAsync(Guid tenantId, string slug, bool activeOnly = false, CancellationToken cancellationToken = default);
    Task<Product?> GetBySlugWithAttributesAsync(Guid tenantId, string slug, bool activeOnly = false, CancellationToken cancellationToken = default);
    Task<bool> ExistsBySkuAsync(Guid tenantId, string sku, Guid? excludeProductId = null, CancellationToken cancellationToken = default);
    Task<bool> ExistsBySlugAsync(Guid tenantId, string slug, Guid? excludeProductId = null, CancellationToken cancellationToken = default);
    Task<(IReadOnlyList<Product> Items, int TotalCount)> GetPagedAsync(
        Guid tenantId,
        Guid? categoryId,
        ProductStatus? status,
        string? searchTerm,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Product>> GetByIdsForTenantAsync(
        Guid tenantId,
        IReadOnlyCollection<Guid> productIds,
        CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Product>> GetAllByTenantAsNoTrackingAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default);
    Task<IReadOnlyDictionary<string, Product>> GetByTenantSkusAsync(
        Guid tenantId,
        IReadOnlyCollection<string> normalizedSkus,
        CancellationToken cancellationToken = default);
}
