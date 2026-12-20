using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Application.Abstractions;

public interface IOrderReturnRepository : IRepository<OrderReturn>
{
    Task<OrderReturn?> GetByIdWithItemsAsync(
        Guid tenantId,
        Guid returnId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<OrderReturn>> GetByOrderAsNoTrackingAsync(
        Guid tenantId,
        Guid orderId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<OrderReturn>> GetByTenantAsNoTrackingAsync(
        Guid tenantId,
        OrderReturnStatus? status = null,
        Guid? orderId = null,
        CancellationToken cancellationToken = default);
}
