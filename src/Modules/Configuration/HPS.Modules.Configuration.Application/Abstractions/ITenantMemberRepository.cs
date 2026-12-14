using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Configuration.Domain.Entities;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface ITenantMemberRepository : IRepository<TenantMember>
{
    Task<TenantMember?> GetByTenantAndUserAsync(
        Guid tenantId,
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<TenantMember?> GetByIdForTenantAsync(
        Guid tenantId,
        Guid memberId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<TenantMember>> GetByTenantIdAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default);
}
