namespace HPS.BuildingBlocks.Application.Abstractions;

public sealed record TenantInfo(Guid Id, Guid OwnerUserId, string Slug, string Name, bool IsActive);

public interface ITenantLookupService
{
    Task<TenantInfo?> GetByIdAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<TenantInfo?> GetBySlugAsync(string slug, CancellationToken cancellationToken = default);
    Task<TenantAccessDecision> CheckAccessAsync(
        Guid tenantId,
        Guid userId,
        string? requiredPermission = null,
        CancellationToken cancellationToken = default);
}
