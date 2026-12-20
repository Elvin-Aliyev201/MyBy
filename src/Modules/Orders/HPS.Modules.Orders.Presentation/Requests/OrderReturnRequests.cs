using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Presentation.Requests;

public sealed record CreateOrderReturnItemRequest(
    Guid OrderItemId,
    int Quantity);

public sealed record CreateOrderReturnRequest(
    string Reason,
    bool RestockItems,
    IReadOnlyList<CreateOrderReturnItemRequest> Items);

public sealed record UpdateOrderReturnStatusRequest(
    OrderReturnStatus Status,
    string? AdminNotes = null);
