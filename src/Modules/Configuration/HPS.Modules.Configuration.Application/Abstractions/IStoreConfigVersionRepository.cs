using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Configuration.Domain.Entities;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface IStoreConfigVersionRepository : IRepository<StoreConfigVersion>
{
    Task<StoreConfigVersion?> GetByTenantAndVersionIdAsync(Guid tenantId, Guid versionId, CancellationToken cancellationToken = default);
    Task<StoreConfigVersion?> GetByTenantAndVersionIdAsNoTrackingAsync(Guid tenantId, Guid versionId, CancellationToken cancellationToken = default);
    Task<StoreConfigVersion?> GetLatestDraftByTenantAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<StoreConfigVersion?> GetPublishedByTenantAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<StoreConfigVersion?> GetPublishedAsNoTrackingByTenantAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<StoreConfigVersion>> GetHistoryAsNoTrackingByTenantAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<int> GetNextVersionNumberAsync(Guid tenantId, CancellationToken cancellationToken = default);
}
