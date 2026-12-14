using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Orders.Domain.Entities;

namespace HPS.Modules.Orders.Application.Abstractions;

public interface ICartRepository : IRepository<Cart>
{
    Task<Cart?> GetActiveBySessionAsync(
        Guid tenantId,
        string sessionToken,
        DateTime utcNow,
        CancellationToken cancellationToken = default);

    Task<Cart?> GetActiveBySessionAsNoTrackingAsync(
        Guid tenantId,
        string sessionToken,
        DateTime utcNow,
        CancellationToken cancellationToken = default);

    Task<bool> TryLockActiveCartAsync(
        Guid tenantId,
        Guid cartId,
        DateTime utcNow,
        CancellationToken cancellationToken = default);

    Task<(IReadOnlyList<Cart> Items, int TotalCount, decimal TotalAbandonedValue, int AbandonedCount, int ActiveCount)> GetAbandonedPagedAsNoTrackingAsync(
        Guid tenantId,
        DateTime utcNow,
        int page,
        int pageSize,
        bool includeActive,
        CancellationToken cancellationToken = default);
}
