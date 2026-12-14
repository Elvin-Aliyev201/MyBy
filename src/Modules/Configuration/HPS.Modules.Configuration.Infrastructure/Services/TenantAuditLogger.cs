using HPS.BuildingBlocks.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Infrastructure.Persistence;

namespace HPS.Modules.Configuration.Infrastructure.Services;

public sealed class TenantAuditLogger(
    ConfigurationDbContext dbContext,
    IDateTimeProvider dateTimeProvider) : ITenantAuditLogger
{
    public async Task LogAsync(
        Guid tenantId,
        Guid actorUserId,
        string action,
        string entityType,
        string? entityId,
        string? summary,
        CancellationToken cancellationToken = default)
    {
        if (tenantId == Guid.Empty || actorUserId == Guid.Empty || string.IsNullOrWhiteSpace(action))
        {
            return;
        }

        var entry = TenantAuditLog.Create(
            tenantId,
            actorUserId,
            action,
            entityType,
            entityId,
            summary,
            dateTimeProvider.UtcNow);

        await dbContext.TenantAuditLogs.AddAsync(entry, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
