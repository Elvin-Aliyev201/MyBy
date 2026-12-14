namespace HPS.BuildingBlocks.Application.Abstractions;

public sealed record TenantAccessDecision(
    bool TenantExists,
    bool HasAccess,
    bool IsOwner,
    string? Role,
    IReadOnlySet<string> Permissions,
    TenantInfo? Tenant);

public interface ITenantAccessService
{
    Task<TenantAccessDecision> CheckAccessAsync(
        Guid tenantId,
        Guid userId,
        string? requiredPermission = null,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Guid>> GetAccessibleTenantIdsAsync(
        Guid userId,
        CancellationToken cancellationToken = default);
}
