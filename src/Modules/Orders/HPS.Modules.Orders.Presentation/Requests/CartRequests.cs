using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Presentation.Requests;

public sealed record AddCartItemRequest(
    Guid ProductId,
    int Quantity);

public sealed record UpdateCartItemRequest(
    int Quantity);

public sealed record CheckoutCartRequest(
    string CustomerName,
    string CustomerPhone,
    string? CustomerEmail,
    string ShippingAddress,
    string? Notes,
    PaymentMethod PaymentMethod,
    string? CouponCode = null,
    string? ShippingMethodId = null);
