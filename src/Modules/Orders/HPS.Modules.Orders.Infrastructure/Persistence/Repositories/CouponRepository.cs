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
}
