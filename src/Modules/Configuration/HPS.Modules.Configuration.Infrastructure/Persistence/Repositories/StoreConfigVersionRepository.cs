using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Repositories;

internal sealed class StoreConfigVersionRepository(ConfigurationDbContext dbContext)
    : EfRepository<StoreConfigVersion, ConfigurationDbContext>(dbContext), IStoreConfigVersionRepository
{
    public async Task<StoreConfigVersion?> GetByTenantAndVersionIdAsync(
        Guid tenantId,
        Guid versionId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet.FirstOrDefaultAsync(
            v => v.TenantId == tenantId && v.Id == versionId,
            cancellationToken);
    }

    public async Task<StoreConfigVersion?> GetByTenantAndVersionIdAsNoTrackingAsync(
        Guid tenantId,
        Guid versionId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .FirstOrDefaultAsync(
                v => v.TenantId == tenantId && v.Id == versionId,
                cancellationToken);
    }

    public async Task<StoreConfigVersion?> GetLatestDraftByTenantAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .Where(v => v.TenantId == tenantId
                && (v.Status == ConfigVersionStatus.Draft || v.Status == ConfigVersionStatus.Validated))
            .OrderByDescending(v => v.VersionNumber)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<StoreConfigVersion?> GetPublishedByTenantAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .Where(v => v.TenantId == tenantId && v.Status == ConfigVersionStatus.Published)
            .OrderByDescending(v => v.VersionNumber)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<StoreConfigVersion?> GetPublishedAsNoTrackingByTenantAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(v => v.TenantId == tenantId && v.Status == ConfigVersionStatus.Published)
            .OrderByDescending(v => v.VersionNumber)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<StoreConfigVersion>> GetHistoryAsNoTrackingByTenantAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(v => v.TenantId == tenantId)
            .OrderByDescending(v => v.VersionNumber)
            .ToListAsync(cancellationToken);
    }

    public async Task<int> GetNextVersionNumberAsync(Guid tenantId, CancellationToken cancellationToken = default)
    {
        var maxVersion = await DbSet
            .AsNoTracking()
            .Where(v => v.TenantId == tenantId)
            .MaxAsync(v => (int?)v.VersionNumber, cancellationToken);

        return (maxVersion ?? 0) + 1;
    }
}
