namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record TenantAccessResponse(
    Guid TenantId,
    bool IsOwner,
    string Role,
    IReadOnlyList<string> Permissions);

public sealed record TenantMemberResponse(
    Guid Id,
    Guid TenantId,
    Guid UserId,
    string Email,
    string FullName,
    string? AvatarUrl,
    string Role,
    string Status,
    bool IsOwner,
    IReadOnlyList<string> Permissions,
    DateTime CreatedAtUtc);

public sealed record TenantAuditLogResponse(
    Guid Id,
    Guid TenantId,
    Guid ActorUserId,
    string ActorEmail,
    string ActorFullName,
    string Action,
    string EntityType,
    string? EntityId,
    string? Summary,
    DateTime CreatedAtUtc);

public sealed record PagedAuditLogsResponse(
    IReadOnlyList<TenantAuditLogResponse> Items,
    int TotalCount,
    int Page,
    int PageSize,
    int TotalPages);
