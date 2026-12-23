using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Application.Contracts;

public sealed record OrderItemResponse(
    Guid Id,
    Guid ProductId,
    Guid? VariantId,
    string? VariantNameSnapshot,
    string ProductTitleSnapshot,
    string SkuSnapshot,
    string AttributesSnapshotJson,
    int Quantity,
    decimal UnitPrice,
    decimal LineTotal);

public sealed record OrderResponse(
    Guid Id,
    Guid TenantId,
    string OrderNumber,
    string CustomerName,
    string CustomerPhone,
    string? CustomerEmail,
    string ShippingAddress,
    string? Notes,
    OrderStatus Status,
    PaymentMethod PaymentMethod,
    string Currency,
    decimal SubtotalAmount,
    decimal DiscountAmount,
    string? CouponCode,
    string? ShippingMethodName,
    decimal ShippingFee,
    decimal TotalAmount,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc,
    IReadOnlyList<OrderItemResponse> Items);

public sealed record OrdersPagedResponse<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PageSize,
    int TotalCount,
    int TotalPages);

public sealed record CheckoutCartCommand(
    string StoreSlug,
    string SessionToken,
    string CustomerName,
    string CustomerPhone,
    string? CustomerEmail,
    string ShippingAddress,
    string? Notes,
    PaymentMethod PaymentMethod,
    string? CouponCode = null,
    string? ShippingMethodId = null,
    string? CustomerSessionToken = null) : ICommand<OrderResponse>;

public sealed record GetStorefrontOrderByNumberQuery(
    string StoreSlug,
    string OrderNumber,
    string CustomerPhone) : IQuery<OrderResponse>;

public sealed record GetTenantOrdersQuery(
    Guid TenantId,
    OrderStatus? Status = null,
    int Page = 1,
    int PageSize = 20) : IQuery<OrdersPagedResponse<OrderResponse>>;

public sealed record GetTenantOrderByIdQuery(
    Guid TenantId,
    Guid OrderId) : IQuery<OrderResponse>;

public sealed record UpdateOrderStatusCommand(
    Guid TenantId,
    Guid OrderId,
    OrderStatus Status) : ICommand<OrderResponse>;
