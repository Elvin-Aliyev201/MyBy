using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Orders.Domain.Errors;

public static class OrdersErrors
{
    public static readonly Error TenantNotFound = Error.NotFound(
        "Orders.TenantNotFound",
        "The requested store was not found.");

    public static readonly Error TenantAccessDenied = Error.Forbidden(
        "Orders.TenantAccessDenied",
        "You do not have permission to manage orders for this store.");

    public static readonly Error CartModuleDisabled = Error.Validation(
        "Orders.CartModuleDisabled",
        "The cart module is disabled for this store.");

    public static readonly Error OrdersModuleDisabled = Error.Validation(
        "Orders.OrdersModuleDisabled",
        "The orders module is disabled for this store.");

    public static readonly Error CartNotFound = Error.NotFound(
        "Orders.CartNotFound",
        "An active cart was not found for this session.");

    public static readonly Error CartEmpty = Error.Validation(
        "Orders.CartEmpty",
        "Cannot checkout an empty cart.");

    public static readonly Error CartItemNotFound = Error.NotFound(
        "Orders.CartItemNotFound",
        "The specified product was not found in the cart.");

    public static readonly Error ProductNotFoundOrInactive = Error.NotFound(
        "Orders.ProductNotFoundOrInactive",
        "The requested product was not found or is no longer active.");

    public static readonly Error InsufficientStock = Error.Validation(
        "Orders.InsufficientStock",
        "Insufficient stock is available for the requested product quantity.");

    public static readonly Error CurrencyMismatch = Error.Validation(
        "Orders.CurrencyMismatch",
        "All items in a cart must share the same currency.");

    public static readonly Error OrderNotFound = Error.NotFound(
        "Orders.OrderNotFound",
        "The requested order was not found.");

    public static readonly Error InvalidOrderStatusTransition = Error.Validation(
        "Orders.InvalidOrderStatusTransition",
        "The requested order status transition is not allowed.");
}
