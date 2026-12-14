using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Configuration.Domain.Entities;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface ITenantRepository : IRepository<Tenant>
{
    Task<Tenant?> GetBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<bool> ExistsBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Tenant>> GetByOwnerUserIdAsync(Guid ownerUserId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Tenant>> GetAccessibleByUserIdAsync(Guid userId, CancellationToken cancellationToken = default);
}
