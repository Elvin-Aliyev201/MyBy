using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Repositories;

internal sealed class CampaignRepository(OrdersDbContext dbContext)
    : EfRepository<Campaign, OrdersDbContext>(dbContext), ICampaignRepository
{
    public async Task<Campaign?> GetByIdForTenantAsync(
        Guid tenantId,
        Guid campaignId,
        CancellationToken cancellationToken = default) =>
        await DbSet.FirstOrDefaultAsync(
            c => c.TenantId == tenantId && c.Id == campaignId,
            cancellationToken);

    public async Task<IReadOnlyList<Campaign>> GetByTenantAsNoTrackingAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default) =>
        await DbSet
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId)
            .OrderByDescending(c => c.Priority)
            .ThenByDescending(c => c.CreatedAtUtc)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Campaign>> GetLiveByTenantAsync(
        Guid tenantId,
        DateTime utcNow,
        CancellationToken cancellationToken = default) =>
        await DbSet
            .Where(c =>
                c.TenantId == tenantId &&
                c.IsActive &&
                c.StartsAtUtc <= utcNow &&
                c.EndsAtUtc >= utcNow)
            .OrderByDescending(c => c.Priority)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Campaign>> GetLiveByTenantAsNoTrackingAsync(
        Guid tenantId,
        DateTime utcNow,
        CancellationToken cancellationToken = default) =>
        await DbSet
            .AsNoTracking()
            .Where(c =>
                c.TenantId == tenantId &&
                c.IsActive &&
                c.StartsAtUtc <= utcNow &&
                c.EndsAtUtc >= utcNow)
            .OrderByDescending(c => c.Priority)
            .ThenBy(c => c.EndsAtUtc)
            .ToListAsync(cancellationToken);
}
