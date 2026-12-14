using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Repositories;

internal sealed class TenantRepository(ConfigurationDbContext dbContext)
    : EfRepository<Tenant, ConfigurationDbContext>(dbContext), ITenantRepository
{
    public async Task<Tenant?> GetBySlugAsync(string slug, CancellationToken cancellationToken = default)
    {
        var normalizedSlug = NormalizeSlug(slug);
        return await DbSet
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.NormalizedSlug == normalizedSlug, cancellationToken);
    }

    public async Task<bool> ExistsBySlugAsync(string slug, CancellationToken cancellationToken = default)
    {
        var normalizedSlug = NormalizeSlug(slug);
        return await DbSet
            .AsNoTracking()
            .AnyAsync(t => t.NormalizedSlug == normalizedSlug, cancellationToken);
    }

    public async Task<IReadOnlyList<Tenant>> GetByOwnerUserIdAsync(
        Guid ownerUserId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(t => t.OwnerUserId == ownerUserId)
            .OrderBy(t => t.CreatedAtUtc)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Tenant>> GetAccessibleByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        var memberTenantIds = DbContext.TenantMembers
            .AsNoTracking()
            .Where(m => m.UserId == userId && m.Status == TenantMemberStatus.Active)
            .Select(m => m.TenantId);

        return await DbSet
            .AsNoTracking()
            .Where(t => t.OwnerUserId == userId || memberTenantIds.Contains(t.Id))
            .OrderBy(t => t.CreatedAtUtc)
            .ToListAsync(cancellationToken);
    }

    private static string NormalizeSlug(string slug) => slug.Trim().ToUpperInvariant();
}
