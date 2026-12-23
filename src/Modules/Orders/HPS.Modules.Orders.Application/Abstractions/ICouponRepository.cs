using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Orders.Domain.Entities;

namespace HPS.Modules.Orders.Application.Abstractions;

public interface ICouponRepository : IRepository<Coupon>
{
    Task<IReadOnlyList<Coupon>> GetByTenantAsNoTrackingAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default);

    Task<Coupon?> GetByIdAsync(
        Guid tenantId,
        Guid couponId,
        CancellationToken cancellationToken = default);

    Task<Coupon?> GetByCodeAsync(
        Guid tenantId,
        string normalizedCode,
        CancellationToken cancellationToken = default);

    Task<Coupon?> GetByCodeAsNoTrackingAsync(
        Guid tenantId,
        string normalizedCode,
        CancellationToken cancellationToken = default);

    Task<bool> ExistsByCodeAsync(
        Guid tenantId,
        string normalizedCode,
        CancellationToken cancellationToken = default);

    Task<bool> TryIncrementUsageAtomicAsync(
        Guid tenantId,
        Guid couponId,
        DateTime utcNow,
        CancellationToken cancellationToken = default);

    Task DecrementUsageAtomicAsync(
        Guid tenantId,
        Guid couponId,
        CancellationToken cancellationToken = default);
}
