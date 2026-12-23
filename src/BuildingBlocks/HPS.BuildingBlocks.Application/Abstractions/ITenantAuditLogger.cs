namespace HPS.BuildingBlocks.Application.Abstractions;

public interface ITenantAuditLogger
{
    Task LogAsync(
        Guid tenantId,
        Guid actorUserId,
        string action,
        string entityType,
        string? entityId,
        string? summary,
        CancellationToken cancellationToken = default);
}
