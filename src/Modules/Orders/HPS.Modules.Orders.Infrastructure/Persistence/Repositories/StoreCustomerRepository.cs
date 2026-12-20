using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Enums;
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
        string rawSessionToken,
        DateTime utcNow,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawSessionToken))
        {
            return null;
        }

        var tokenHash = CustomerSessionTokenGenerator.HashToken(rawSessionToken);
        return await DbSet
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId
                    && c.SessionToken == tokenHash
                    && c.SessionToken != string.Empty
                    && c.SessionTokenExpiresAtUtc > utcNow,
                cancellationToken);
    }

    public async Task<StoreCustomer?> GetBySessionTokenAsNoTrackingAsync(
        Guid tenantId,
        string rawSessionToken,
        DateTime utcNow,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(rawSessionToken))
        {
            return null;
        }

        var tokenHash = CustomerSessionTokenGenerator.HashToken(rawSessionToken);
        return await DbSet
            .AsNoTracking()
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId
                    && c.SessionToken == tokenHash
                    && c.SessionToken != string.Empty
                    && c.SessionTokenExpiresAtUtc > utcNow,
                cancellationToken);
    }

    public async Task<StoreCustomer?> GetByIdForTenantAsync(
        Guid tenantId,
        Guid customerId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId && c.Id == customerId,
                cancellationToken);
    }

    public async Task<StoreCustomer?> GetByIdForTenantAsNoTrackingAsync(
        Guid tenantId,
        Guid customerId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .FirstOrDefaultAsync(
                c => c.TenantId == tenantId && c.Id == customerId,
                cancellationToken);
    }

    public async Task<IReadOnlyList<(StoreCustomer Customer, int OrdersCount, decimal TotalSpent, DateTime? LastOrderAtUtc)>> GetWithOrdersCountByTenantAsNoTrackingAsync(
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
                    o.StoreCustomerId == c.Id),
                TotalSpent = DbContext.Orders
                    .Where(o =>
                        o.TenantId == tenantId &&
                        o.StoreCustomerId == c.Id &&
                        o.Status != OrderStatus.Cancelled)
                    .Sum(o => (decimal?)o.TotalAmount) ?? 0m,
                LastOrderAtUtc = DbContext.Orders
                    .Where(o =>
                        o.TenantId == tenantId &&
                        o.StoreCustomerId == c.Id)
                    .Max(o => (DateTime?)o.CreatedAtUtc)
            })
            .ToListAsync(cancellationToken);

        return rows
            .Select(r => (
                r.Customer,
                r.OrdersCount,
                Math.Round(r.TotalSpent, 2, MidpointRounding.AwayFromZero),
                r.LastOrderAtUtc))
            .ToList();
    }
}
