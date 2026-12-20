using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Configuration.Domain.Entities;

public sealed class TenantAuditLog : Entity
{
    private const int MaxActionLength = 80;
    private const int MaxEntityTypeLength = 64;
    private const int MaxEntityIdLength = 128;
    private const int MaxSummaryLength = 500;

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

        var normalizedAction = Truncate(action.Trim(), MaxActionLength);
        var normalizedEntityType = Truncate(entityType.Trim(), MaxEntityTypeLength);
        var trimmedEntityId = string.IsNullOrWhiteSpace(entityId)
            ? null
            : Truncate(entityId.Trim(), MaxEntityIdLength);
        var trimmedSummary = string.IsNullOrWhiteSpace(summary)
            ? null
            : Truncate(summary.Trim(), MaxSummaryLength);

        return new TenantAuditLog(
            Guid.NewGuid(),
            tenantId,
            actorUserId,
            normalizedAction,
            normalizedEntityType,
            trimmedEntityId,
            trimmedSummary,
            createdAtUtc);
    }

    private static string Truncate(string value, int maxLength) =>
        value.Length <= maxLength ? value : value[..maxLength];
}
