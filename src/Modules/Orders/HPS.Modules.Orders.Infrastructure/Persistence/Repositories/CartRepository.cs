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
}
