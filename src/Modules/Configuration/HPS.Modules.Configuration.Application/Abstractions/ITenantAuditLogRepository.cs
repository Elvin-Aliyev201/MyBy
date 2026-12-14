using HPS.Modules.Configuration.Domain.Entities;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface ITenantAuditLogRepository
{
    Task AddAsync(TenantAuditLog entry, CancellationToken cancellationToken = default);

    Task<(IReadOnlyList<TenantAuditLog> Items, int TotalCount)> GetPagedByTenantAsync(
        Guid tenantId,
        int page,
        int pageSize,
        string? actionFilter,
        CancellationToken cancellationToken = default);
}
