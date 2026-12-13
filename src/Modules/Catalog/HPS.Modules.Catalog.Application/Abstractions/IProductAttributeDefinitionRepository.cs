using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Catalog.Domain.Entities;

namespace HPS.Modules.Catalog.Application.Abstractions;

public interface IProductAttributeDefinitionRepository : IRepository<ProductAttributeDefinition>
{
    Task<ProductAttributeDefinition?> GetByKeyAsync(Guid tenantId, string key, CancellationToken cancellationToken = default);
    Task<bool> ExistsByKeyAsync(Guid tenantId, string key, Guid? excludeAttributeId = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProductAttributeDefinition>> GetByTenantAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<bool> HasProductValuesAsync(Guid tenantId, Guid attributeDefinitionId, CancellationToken cancellationToken = default);
}
