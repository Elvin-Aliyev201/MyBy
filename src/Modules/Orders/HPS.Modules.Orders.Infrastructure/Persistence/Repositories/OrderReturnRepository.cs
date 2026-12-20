using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Repositories;

internal sealed class OrderReturnRepository(OrdersDbContext dbContext)
    : EfRepository<OrderReturn, OrdersDbContext>(dbContext), IOrderReturnRepository
{
    public async Task<OrderReturn?> GetByIdWithItemsAsync(
        Guid tenantId,
        Guid returnId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .Include(r => r.Items)
            .FirstOrDefaultAsync(
                r => r.TenantId == tenantId && r.Id == returnId,
                cancellationToken);
    }

    public async Task<IReadOnlyList<OrderReturn>> GetByOrderAsNoTrackingAsync(
        Guid tenantId,
        Guid orderId,
        CancellationToken cancellationToken = default)
    {
        return await DbSet
            .AsNoTracking()
            .Include(r => r.Items)
            .Where(r => r.TenantId == tenantId && r.OrderId == orderId)
            .OrderByDescending(r => r.CreatedAtUtc)
            .ThenBy(r => r.Id)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<OrderReturn>> GetByTenantAsNoTrackingAsync(
        Guid tenantId,
        OrderReturnStatus? status = null,
        Guid? orderId = null,
        CancellationToken cancellationToken = default)
    {
        var query = DbSet
            .AsNoTracking()
            .Where(r => r.TenantId == tenantId);

        if (status.HasValue)
        {
            query = query.Where(r => r.Status == status.Value);
        }

        if (orderId.HasValue)
        {
            query = query.Where(r => r.OrderId == orderId.Value);
        }

        return await query
            .Include(r => r.Items)
            .OrderByDescending(r => r.CreatedAtUtc)
            .ThenBy(r => r.Id)
            .ToListAsync(cancellationToken);
    }
}
