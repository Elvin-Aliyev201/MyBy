using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Repositories;

internal sealed class StoreCustomerRepository(OrdersDbContext dbContext)
    : EfRepository<StoreCustomer, OrdersDbContext>(dbContext), IStoreCustomerRepository
{
    public async Task<bool> ExistsByEmailAsync(
        Guid tenantId,
        string normalizedEmail,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .AnyAsync(
                c => c.TenantId == tenantId && c.NormalizedEmail == normalizedEmail,
                cancellationToken);
    }

    public async Task<StoreCustomer?> GetByEmailAsync(
        Guid tenantId,
        string normalizedEmail,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId && c.NormalizedEmail == normalizedEmail,
                cancellationToken);
    }

    public async Task<StoreCustomer?> GetBySessionTokenAsync(
        Guid tenantId,
        string sessionToken,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId && c.SessionToken == sessionToken,
                cancellationToken);
    }

    public async Task<StoreCustomer?> GetBySessionTokenAsNoTrackingAsync(
        Guid tenantId,
        string sessionToken,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId && c.SessionToken == sessionToken,
                cancellationToken);
    }

    public async Task<IReadOnlyList<(StoreCustomer Customer, int OrdersCount)>> GetWithOrdersCountByTenantAsNoTrackingAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        var rows = await DbSet
            .AsNoTracking()
            .Where(c => c.TenantId == tenantId)
            .OrderByDescending(c => c.CreatedAtUtc)
            .ThenBy(c => c.FullName)
            .Select(c => new
            {
                Customer = c,
                OrdersCount = DbContext.Orders.Count(o =>
                    o.TenantId == tenantId &&
                    ((o.CustomerEmail != null && o.CustomerEmail == c.Email) || o.CustomerPhone == c.Phone))
            })
            .ToListAsync(cancellationToken);

        return rows
            .Select(r => (r.Customer, r.OrdersCount))
            .ToList();
    }
}
