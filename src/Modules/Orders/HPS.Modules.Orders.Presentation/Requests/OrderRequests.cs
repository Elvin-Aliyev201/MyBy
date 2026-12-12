using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Presentation.Requests;

public sealed record UpdateOrderStatusRequest(OrderStatus Status);
