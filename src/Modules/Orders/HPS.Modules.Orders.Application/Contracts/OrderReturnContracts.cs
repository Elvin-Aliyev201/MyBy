using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Application.Contracts;

public sealed record OrderReturnItemResponse(
    Guid Id,
    Guid OrderItemId,
    Guid ProductId,
    Guid? VariantId,
    string ProductTitleSnapshot,
    string SkuSnapshot,
    string? VariantNameSnapshot,
    int Quantity,
    decimal UnitPrice,
    decimal LineRefundAmount);

public sealed record OrderReturnResponse(
    Guid Id,
    Guid TenantId,
    Guid OrderId,
    string OrderNumber,
    string ReturnNumber,
    OrderReturnStatus Status,
    string Reason,
    string? AdminNotes,
    decimal RefundAmount,
    string Currency,
    bool RestockItems,
    bool StockRestored,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc,
    DateTime? ProcessedAtUtc,
    IReadOnlyList<OrderReturnItemResponse> Items);

public sealed record CreateOrderReturnItemInput(
    Guid OrderItemId,
    int Quantity);

public sealed record CreateOrderReturnCommand(
    Guid TenantId,
    Guid OrderId,
    string Reason,
    bool RestockItems,
    IReadOnlyList<CreateOrderReturnItemInput> Items) : ICommand<OrderReturnResponse>;

public sealed record UpdateOrderReturnStatusCommand(
    Guid TenantId,
    Guid ReturnId,
    OrderReturnStatus Status,
    string? AdminNotes) : ICommand<OrderReturnResponse>;

public sealed record GetTenantOrderReturnsQuery(
    Guid TenantId,
    OrderReturnStatus? Status,
    Guid? OrderId) : IQuery<IReadOnlyList<OrderReturnResponse>>;

public sealed record GetOrderReturnsByOrderQuery(
    Guid TenantId,
    Guid OrderId) : IQuery<IReadOnlyList<OrderReturnResponse>>;
