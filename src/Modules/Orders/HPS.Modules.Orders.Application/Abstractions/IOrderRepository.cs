using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Application.Abstractions;

public interface IOrderRepository : IRepository<Order>
{
    Task<Order?> GetByIdWithItemsAsync(
        Guid tenantId,
        Guid orderId,
        CancellationToken cancellationToken = default);

    Task<Order?> GetByIdWithItemsAsNoTrackingAsync(
        Guid tenantId,
        Guid orderId,
        CancellationToken cancellationToken = default);

    Task<Order?> GetByOrderNumberAsNoTrackingAsync(
        Guid tenantId,
        string orderNumber,
        CancellationToken cancellationToken = default);

    Task<(IReadOnlyList<Order> Items, int TotalCount)> GetPagedAsNoTrackingAsync(
        Guid tenantId,
        OrderStatus? status,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Order>> GetByCustomerContactAsNoTrackingAsync(
        Guid tenantId,
        string email,
        string phone,
        CancellationToken cancellationToken = default);
}
