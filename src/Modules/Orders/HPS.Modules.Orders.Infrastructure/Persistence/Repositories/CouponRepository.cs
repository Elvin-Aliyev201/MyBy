using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Repositories;

internal sealed class CouponRepository(OrdersDbContext dbContext)
    : EfRepository<Coupon, OrdersDbContext>(dbContext), ICouponRepository
{
    public async Task<IReadOnlyList<Coupon>> GetByTenantAsNoTrackingAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId)
            .OrderByDescending(c => c.CreatedAtUtc)
            .ThenBy(c => c.Code)
            .ToListAsync(cancellationToken);
    }

    public async Task<Coupon?> GetByIdAsync(
        Guid tenantId,
        Guid couponId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId && c.Id == couponId,
                cancellationToken);
    }

    public async Task<Coupon?> GetByCodeAsync(
        Guid tenantId,
        string normalizedCode,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId && c.NormalizedCode == normalizedCode,
                cancellationToken);
    }

    public async Task<Coupon?> GetByCodeAsNoTrackingAsync(
        Guid tenantId,
        string normalizedCode,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId && c.NormalizedCode == normalizedCode,
                cancellationToken);
    }

    public async Task<bool> ExistsByCodeAsync(
        Guid tenantId,
        string normalizedCode,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .AnyAsync(
                c => c.TenantId == tenantId && c.NormalizedCode == normalizedCode,
                cancellationToken);
    }

    public async Task<bool> TryIncrementUsageAtomicAsync(
        Guid tenantId,
        Guid couponId,
        DateTime utcNow,
        CancellationToken cancellationToken = default)
    {
        var affected = await DbContext.Database.ExecuteSqlInterpolatedAsync(
            $"""
            UPDATE [orders].[Coupons]
            SET [CurrentUsageCount] = [CurrentUsageCount] + 1, [UpdatedAtUtc] = {utcNow}
            WHERE [TenantId] = {tenantId}
              AND [Id] = {couponId}
              AND [IsActive] = 1
              AND ([ExpiresAtUtc] IS NULL OR [ExpiresAtUtc] > {utcNow})
              AND ([MaxUsageCount] IS NULL OR [CurrentUsageCount] < [MaxUsageCount])
            """,
            cancellationToken);

        return affected > 0;
    }

    public async Task DecrementUsageAtomicAsync(
        Guid tenantId,
        Guid couponId,
        CancellationToken cancellationToken = default)
    {
        await DbContext.Database.ExecuteSqlInterpolatedAsync(
            $"""
            UPDATE [orders].[Coupons]
            SET [CurrentUsageCount] = CASE WHEN [CurrentUsageCount] > 0 THEN [CurrentUsageCount] - 1 ELSE 0 END
            WHERE [TenantId] = {tenantId} AND [Id] = {couponId}
            """,
            cancellationToken);
    }
}
