namespace HPS.Modules.PlatformAdmin.Application.Contracts;

public sealed record PlatformPingResponse(
    string Status,
    string Module,
    Guid? ActorUserId,
    string? ActorEmail,
    DateTime UtcNow);
