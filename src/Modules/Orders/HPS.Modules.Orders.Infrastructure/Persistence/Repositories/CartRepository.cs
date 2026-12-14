using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Repositories;

internal sealed class CartRepository(OrdersDbContext dbContext)
    : EfRepository<Cart, OrdersDbContext>(dbContext), ICartRepository
{
    public async Task<Cart?> GetActiveBySessionAsync(
        Guid tenantId,
        string sessionToken,
        DateTime utcNow,
        CancellationToken cancellationToken = default)
    {
        var normalizedToken = sessionToken.Trim();
        return await DbSet
            .Include(c => c.Items)
            .OrderByDescending(c => c.CreatedAtUtc)
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId
                    && c.SessionToken == normalizedToken
                    && c.Status == CartStatus.Active
                    && c.ExpiresAtUtc > utcNow,
                cancellationToken);
    }

    public async Task<Cart?> GetActiveBySessionAsNoTrackingAsync(
        Guid tenantId,
        string sessionToken,
        DateTime utcNow,
        CancellationToken cancellationToken = default)
    {
        var normalizedToken = sessionToken.Trim();
        return await DbSet
            .AsNoTracking()
            .Include(c => c.Items)
            .OrderByDescending(c => c.CreatedAtUtc)
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId
                    && c.SessionToken == normalizedToken
                    && c.Status == CartStatus.Active
                    && c.ExpiresAtUtc > utcNow,
                cancellationToken);
    }

    public async Task<bool> TryLockActiveCartAsync(
        Guid tenantId,
        Guid cartId,
        DateTime utcNow,
        CancellationToken cancellationToken = default)
    {
        var count = await DbContext.Database
            .SqlQuery<int>(
                $"""
                SELECT COUNT(1) AS [Value]
                FROM [orders].[Carts] WITH (UPDLOCK, ROWLOCK)
                WHERE [TenantId] = {tenantId}
                    AND [Id] = {cartId}
                    AND [Status] = 'Active'
                    AND [ExpiresAtUtc] > {utcNow}
                """)
            .FirstAsync(cancellationToken);

        return count > 0;
    }

    public async Task<(IReadOnlyList<Cart> Items, int TotalCount, decimal TotalAbandonedValue, int AbandonedCount, int ActiveCount)> GetAbandonedPagedAsNoTrackingAsync(
        Guid tenantId,
        DateTime utcNow,
        int page,
        int pageSize,
        bool includeActive,
        CancellationToken cancellationToken = default)
    {
        var normalizedPage = Math.Max(1, page);
        var normalizedPageSize = Math.Clamp(pageSize, 1, 100);

        var baseQuery = DbSet
            .AsNoTracking()
            .Where(c =>
                c.TenantId == tenantId &&
                c.Status == CartStatus.Active &&
                c.Items.Any());

        var abandonedCount = await baseQuery.CountAsync(
            c => c.ExpiresAtUtc < utcNow,
            cancellationToken);

        var activeCount = await baseQuery.CountAsync(
            c => c.ExpiresAtUtc >= utcNow,
            cancellationToken);

        var filteredQuery = includeActive
            ? baseQuery
            : baseQuery.Where(c => c.ExpiresAtUtc < utcNow);

        var totalCount = includeActive
            ? abandonedCount + activeCount
            : abandonedCount;

        var totalAbandonedValue = await filteredQuery
            .SelectMany(c => c.Items)
            .SumAsync(i => (decimal?)(i.UnitPriceSnapshot * i.Quantity), cancellationToken) ?? 0m;

        var items = await filteredQuery
            .Include(c => c.Items)
            .OrderByDescending(c => c.UpdatedAtUtc ?? c.CreatedAtUtc)
            .ThenByDescending(c => c.CreatedAtUtc)
            .ThenBy(c => c.Id)
            .Skip((normalizedPage - 1) * normalizedPageSize)
            .Take(normalizedPageSize)
            .ToListAsync(cancellationToken);

        return (
            items,
            totalCount,
            Math.Round(totalAbandonedValue, 2, MidpointRounding.AwayFromZero),
            abandonedCount,
            activeCount);
    }
}
