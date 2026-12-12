using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Catalog.Domain.Entities;

namespace HPS.Modules.Catalog.Application.Abstractions;

public interface ICategoryRepository : IRepository<Category>
{
    Task<Category?> GetBySlugAsync(Guid tenantId, string slug, CancellationToken cancellationToken = default);
    Task<bool> ExistsBySlugAsync(Guid tenantId, string slug, Guid? excludeCategoryId = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Category>> GetByTenantAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Category>> GetActiveByTenantAsync(Guid tenantId, CancellationToken cancellationToken = default);
}
