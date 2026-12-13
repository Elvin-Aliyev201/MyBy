using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Catalog.Domain.Entities;

namespace HPS.Modules.Catalog.Application.Abstractions;

public interface IProductVariantRepository : IRepository<ProductVariant>
{
    Task<bool> ExistsBySkuAsync(Guid tenantId, string sku, Guid? excludeVariantId = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProductVariant>> GetByProductAsync(Guid tenantId, Guid productId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProductVariant>> GetActiveByProductAsync(Guid tenantId, Guid productId, CancellationToken cancellationToken = default);
}
