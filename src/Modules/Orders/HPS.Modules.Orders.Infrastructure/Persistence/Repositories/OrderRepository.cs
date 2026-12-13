using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Repositories;

internal sealed class OrderRepository(OrdersDbContext dbContext)
    : EfRepository<Order, OrdersDbContext>(dbContext), IOrderRepository
{
    private const int MinPage = 1;
    private const int MinPageSize = 1;
    private const int MaxPageSize = 100;

    public async Task<Order?> GetByIdWithItemsAsync(
        Guid tenantId,
        Guid orderId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .Include(o => o.Items)
            .FirstOrDefaultAsync(
                o => o.TenantId == tenantId && o.Id == orderId,
                cancellationToken);
    }

    public async Task<Order?> GetByIdWithItemsAsNoTrackingAsync(
        Guid tenantId,
        Guid orderId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(
                o => o.TenantId == tenantId && o.Id == orderId,
                cancellationToken);
    }

    public async Task<Order?> GetByOrderNumberAsNoTrackingAsync(
        Guid tenantId,
        string orderNumber,
        CancellationToken cancellationToken = default)
    {
        var normalizedOrderNumber = orderNumber.Trim();
        return await DbSet
            .AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(
                o => o.TenantId == tenantId && o.OrderNumber == normalizedOrderNumber,
                cancellationToken);
    }

    public async Task<(IReadOnlyList<Order> Items, int TotalCount)> GetPagedAsNoTrackingAsync(
        Guid tenantId,
        OrderStatus? status,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var normalizedPage = Math.Max(MinPage, page);
        var normalizedPageSize = Math.Clamp(pageSize, MinPageSize, MaxPageSize);

        var query = DbSet
            .AsNoTracking()
            .Where(o => o.TenantId == tenantId);

        if (status.HasValue)
        {
            query = query.Where(o => o.Status == status.Value);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .Include(o => o.Items)
            .OrderByDescending(o => o.CreatedAtUtc)
            .ThenBy(o => o.Id)
            .Skip((normalizedPage - 1) * normalizedPageSize)
            .Take(normalizedPageSize)
            .ToListAsync(cancellationToken);

        return (items, totalCount);
    }

    public async Task<IReadOnlyList<Order>> GetByCustomerContactAsNoTrackingAsync(
        Guid tenantId,
        string email,
        string phone,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();
        var normalizedPhone = phone.Trim();

        return await DbSet
            .AsNoTracking()
            .Include(o => o.Items)
            .Where(o =>
                o.TenantId == tenantId &&
                ((o.CustomerEmail != null && o.CustomerEmail == normalizedEmail) ||
                 o.CustomerPhone == normalizedPhone))
            .OrderByDescending(o => o.CreatedAtUtc)
            .ThenBy(o => o.Id)
            .ToListAsync(cancellationToken);
    }
}
