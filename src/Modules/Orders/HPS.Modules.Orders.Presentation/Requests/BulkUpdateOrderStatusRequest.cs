using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Presentation.Requests;

public sealed record BulkUpdateOrderStatusRequest(
    IReadOnlyList<Guid> OrderIds,
    OrderStatus Status);
