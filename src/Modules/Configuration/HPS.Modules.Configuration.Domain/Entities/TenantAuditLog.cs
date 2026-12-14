using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Configuration.Domain.Entities;

public sealed class TenantAuditLog : Entity
{
    private TenantAuditLog()
    {
    }

    private TenantAuditLog(
        Guid id,
        Guid tenantId,
        Guid actorUserId,
        string action,
        string entityType,
        string? entityId,
        string? summary,
        DateTime createdAtUtc)
        : base(id)
    {
        TenantId = tenantId;
        ActorUserId = actorUserId;
        Action = action;
        EntityType = entityType;
        EntityId = entityId;
        Summary = summary;
        CreatedAtUtc = createdAtUtc;
    }

    public Guid TenantId { get; private set; }
    public Guid ActorUserId { get; private set; }
    public string Action { get; private set; } = string.Empty;
    public string EntityType { get; private set; } = string.Empty;
    public string? EntityId { get; private set; }
    public string? Summary { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }

    public static TenantAuditLog Create(
        Guid tenantId,
        Guid actorUserId,
        string action,
        string entityType,
        string? entityId,
        string? summary,
        DateTime createdAtUtc)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        if (actorUserId == Guid.Empty)
        {
            throw new ArgumentException("Actor user id cannot be empty.", nameof(actorUserId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(action);
        ArgumentException.ThrowIfNullOrWhiteSpace(entityType);

        var trimmedEntityId = string.IsNullOrWhiteSpace(entityId) ? null : entityId.Trim();
        var trimmedSummary = string.IsNullOrWhiteSpace(summary) ? null : summary.Trim();
        if (trimmedSummary is { Length: > 500 })
        {
            trimmedSummary = trimmedSummary[..500];
        }

        return new TenantAuditLog(
            Guid.NewGuid(),
            tenantId,
            actorUserId,
            action.Trim(),
            entityType.Trim(),
            trimmedEntityId,
            trimmedSummary,
            createdAtUtc);
    }
}
