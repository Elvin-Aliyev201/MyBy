using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.PlatformAdmin.Domain.Entities;

public sealed class PlatformAuditLog : Entity
{
    private PlatformAuditLog()
    {
    }

    private PlatformAuditLog(
        Guid id,
        Guid actorUserId,
        string actorEmail,
        string action,
        string targetType,
        string? targetId,
        string? reason,
        string? metadataJson,
        string? correlationId,
        DateTime createdAtUtc)
        : base(id)
    {
        ActorUserId = actorUserId;
        ActorEmail = actorEmail.Trim();
        Action = action.Trim();
        TargetType = targetType.Trim();
        TargetId = NormalizeOptional(targetId);
        Reason = NormalizeOptional(reason);
        MetadataJson = NormalizeOptional(metadataJson);
        CorrelationId = NormalizeOptional(correlationId);
        CreatedAtUtc = createdAtUtc;
    }

    public Guid ActorUserId { get; private set; }
    public string ActorEmail { get; private set; } = string.Empty;
    public string Action { get; private set; } = string.Empty;
    public string TargetType { get; private set; } = string.Empty;
    public string? TargetId { get; private set; }
    public string? Reason { get; private set; }
    public string? MetadataJson { get; private set; }
    public string? CorrelationId { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }

    public static PlatformAuditLog Create(
        Guid actorUserId,
        string actorEmail,
        string action,
        string targetType,
        string? targetId,
        string? reason,
        string? metadataJson,
        string? correlationId,
        DateTime createdAtUtc)
    {
        if (actorUserId == Guid.Empty)
        {
            throw new ArgumentException("Actor user id cannot be empty.", nameof(actorUserId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(actorEmail);
        ArgumentException.ThrowIfNullOrWhiteSpace(action);
        ArgumentException.ThrowIfNullOrWhiteSpace(targetType);

        return new PlatformAuditLog(
            Guid.NewGuid(),
            actorUserId,
            actorEmail,
            action,
            targetType,
            targetId,
            reason,
            metadataJson,
            correlationId,
            createdAtUtc);
    }

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
