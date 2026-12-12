namespace HPS.BuildingBlocks.Application.Abstractions;

public sealed record TenantInfo(Guid Id, Guid OwnerUserId, string Slug, string Name, bool IsActive);

public interface ITenantLookupService
{
    Task<TenantInfo?> GetByIdAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<TenantInfo?> GetBySlugAsync(string slug, CancellationToken cancellationToken = default);
}
