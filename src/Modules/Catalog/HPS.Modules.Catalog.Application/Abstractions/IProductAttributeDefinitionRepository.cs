using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Application.Abstractions;

public interface IProductAttributeDefinitionRepository : IRepository<ProductAttributeDefinition>
{
    Task<ProductAttributeDefinition?> GetByKeyAsync(Guid tenantId, string key, CancellationToken cancellationToken = default);
    Task<bool> ExistsByKeyAsync(Guid tenantId, string key, Guid? excludeAttributeId = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProductAttributeDefinition>> GetByTenantAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<bool> HasProductValuesAsync(Guid tenantId, Guid attributeDefinitionId, CancellationToken cancellationToken = default);
    Task<bool> HasValuesOutsideOptionsAsync(Guid tenantId, Guid attributeDefinitionId, CatalogAttributeDataType dataType, IReadOnlySet<string> allowedOptions, CancellationToken cancellationToken = default);
    Task<bool> HasValuesOutsideRangeAsync(Guid tenantId, Guid attributeDefinitionId, decimal? min, decimal? max, CancellationToken cancellationToken = default);
}
