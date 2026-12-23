using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Catalog.Domain.Entities;

namespace HPS.Modules.Catalog.Application.Abstractions;

public interface IBrandRepository : IRepository<Brand>
{
    Task<bool> ExistsBySlugAsync(Guid tenantId, string slug, Guid? excludeBrandId = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Brand>> GetByTenantAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Brand>> GetActiveByTenantAsync(Guid tenantId, CancellationToken cancellationToken = default);
}
