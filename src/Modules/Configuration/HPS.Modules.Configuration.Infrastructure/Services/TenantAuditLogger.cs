using HPS.BuildingBlocks.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace HPS.Modules.Configuration.Infrastructure.Services;

public sealed class TenantAuditLogger(
    ConfigurationDbContext dbContext,
    IDateTimeProvider dateTimeProvider,
    ILogger<TenantAuditLogger> logger) : ITenantAuditLogger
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

        try
        {
            await dbContext.TenantAuditLogs.AddAsync(entry, cancellationToken);
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (Exception ex)
        {
            dbContext.Entry(entry).State = EntityState.Detached;
            logger.LogWarning(
                ex,
                "Failed to persist tenant audit log {Action} for tenant {TenantId} on {EntityType}.",
                entry.Action,
                tenantId,
                entry.EntityType);
        }
    }
}
