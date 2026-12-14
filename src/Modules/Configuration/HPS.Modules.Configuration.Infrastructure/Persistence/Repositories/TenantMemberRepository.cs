using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Repositories;

internal sealed class TenantMemberRepository(ConfigurationDbContext dbContext)
    : EfRepository<TenantMember, ConfigurationDbContext>(dbContext), ITenantMemberRepository
{
    public async Task<TenantMember?> GetByTenantAndUserAsync(
        Guid tenantId,
        Guid userId,
        CancellationToken cancellationToken = default) =>
        await DbSet
            .AsNoTracking()
            .FirstOrDefaultAsync(m => m.TenantId == tenantId && m.UserId == userId, cancellationToken);

    public async Task<TenantMember?> GetByIdForTenantAsync(
        Guid tenantId,
        Guid memberId,
        CancellationToken cancellationToken = default) =>
        await DbSet
            .FirstOrDefaultAsync(m => m.TenantId == tenantId && m.Id == memberId, cancellationToken);

    public async Task<IReadOnlyList<TenantMember>> GetByTenantIdAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default) =>
        await DbSet
            .AsNoTracking()
            .Where(m => m.TenantId == tenantId)
            .OrderBy(m => m.CreatedAtUtc)
            .ToListAsync(cancellationToken);
}
