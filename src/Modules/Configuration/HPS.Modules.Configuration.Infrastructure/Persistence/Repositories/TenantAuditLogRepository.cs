using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Repositories;

internal sealed class TenantAuditLogRepository(ConfigurationDbContext dbContext) : ITenantAuditLogRepository
{
    public async Task AddAsync(TenantAuditLog entry, CancellationToken cancellationToken = default)
    {
        await dbContext.TenantAuditLogs.AddAsync(entry, cancellationToken);
    }

    public async Task<(IReadOnlyList<TenantAuditLog> Items, int TotalCount)> GetPagedByTenantAsync(
        Guid tenantId,
        int page,
        int pageSize,
        string? actionFilter,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.TenantAuditLogs
            .AsNoTracking()
            .Where(l => l.TenantId == tenantId);

        if (!string.IsNullOrWhiteSpace(actionFilter))
        {
            var normalizedAction = actionFilter.Trim();
            query = query.Where(l => l.Action == normalizedAction);
        }

        var totalCount = await query.CountAsync(cancellationToken);
        var items = await query
            .OrderByDescending(l => l.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }
}
