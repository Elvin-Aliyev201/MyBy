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
            .ThenBy(c => c.EndsAtUtc)
            .ThenBy(c => c.CreatedAtUtc)
            .ThenBy(c => c.Id)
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
            .ThenBy(c => c.CreatedAtUtc)
            .ThenBy(c => c.Id)
            .ToListAsync(cancellationToken);

    public async Task<bool> TryRecordUsageAtomicAsync(
        Guid tenantId,
        Guid campaignId,
        decimal discountAmount,
        DateTime utcNow,
        CancellationToken cancellationToken = default)
    {
        var roundedDiscount = Math.Round(discountAmount, 2, MidpointRounding.AwayFromZero);
        var affected = await DbSet
            .Where(c =>
                c.Id == campaignId &&
                c.TenantId == tenantId &&
                c.IsActive &&
                c.StartsAtUtc <= utcNow &&
                c.EndsAtUtc >= utcNow)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(c => c.AppliedOrdersCount, c => c.AppliedOrdersCount + 1)
                    .SetProperty(c => c.TotalDiscountGiven, c => c.TotalDiscountGiven + roundedDiscount)
                    .SetProperty(c => c.UpdatedAtUtc, utcNow),
                cancellationToken);

        return affected > 0;
    }

    public async Task RevertUsageAtomicAsync(
        Guid tenantId,
        Guid campaignId,
        decimal discountAmount,
        DateTime utcNow,
        CancellationToken cancellationToken = default)
    {
        var roundedDiscount = Math.Round(Math.Max(0m, discountAmount), 2, MidpointRounding.AwayFromZero);
        await DbSet
            .Where(c => c.Id == campaignId && c.TenantId == tenantId)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(
                        c => c.AppliedOrdersCount,
                        c => c.AppliedOrdersCount > 0 ? c.AppliedOrdersCount - 1 : 0)
                    .SetProperty(
                        c => c.TotalDiscountGiven,
                        c => c.TotalDiscountGiven > roundedDiscount ? c.TotalDiscountGiven - roundedDiscount : 0m)
                    .SetProperty(c => c.UpdatedAtUtc, utcNow),
                cancellationToken);
    }
}
