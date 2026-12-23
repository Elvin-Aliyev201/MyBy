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

    public static readonly Error VariantNotFoundOrInactive = Error.NotFound(
        "Orders.VariantNotFoundOrInactive",
        "The requested product variant was not found or is no longer active.");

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

    public static readonly Error CouponsModuleDisabled = Error.Validation(
        "Orders.CouponsModuleDisabled",
        "The coupons module is disabled for this store.");

    public static readonly Error CouponNotFound = Error.NotFound(
        "Orders.CouponNotFound",
        "The requested coupon was not found.");

    public static readonly Error CouponCodeAlreadyExists = Error.Conflict(
        "Orders.CouponCodeAlreadyExists",
        "A coupon with this code already exists for this store.");

    public static readonly Error CouponInactive = Error.Validation(
        "Orders.CouponInactive",
        "This coupon is no longer active.");

    public static readonly Error CouponExpired = Error.Validation(
        "Orders.CouponExpired",
        "This coupon has expired.");

    public static readonly Error CouponUsageLimitReached = Error.Validation(
        "Orders.CouponUsageLimitReached",
        "This coupon has reached its maximum usage limit.");

    public static readonly Error CouponMinOrderNotMet = Error.Validation(
        "Orders.CouponMinOrderNotMet",
        "The order subtotal does not meet the minimum amount required for this coupon.");

    public static readonly Error InvalidShippingMethod = Error.Validation(
        "Orders.InvalidShippingMethod",
        "The selected shipping method is invalid or unavailable.");

    public static readonly Error NoShippingMethodsConfigured = Error.Validation(
        "Orders.NoShippingMethodsConfigured",
        "Shipping is enabled for this store, but no active shipping methods are configured.");

    public static readonly Error CustomersModuleDisabled = Error.Validation(
        "Orders.CustomersModuleDisabled",
        "The customers module is disabled for this store.");

    public static readonly Error CustomerEmailAlreadyExists = Error.Conflict(
        "Orders.CustomerEmailAlreadyExists",
        "A customer account with this email already exists for this store.");

    public static readonly Error CustomerInvalidCredentials = Error.Unauthorized(
        "Orders.CustomerInvalidCredentials",
        "The provided email or password is invalid.");

    public static readonly Error CustomerSessionInvalid = Error.Unauthorized(
        "Orders.CustomerSessionInvalid",
        "The customer session token is missing or invalid.");

    public static readonly Error CheckoutConcurrencyConflict = Error.Conflict(
        "Orders.CheckoutConcurrencyConflict",
        "This cart is already being checked out or has already been converted.");

    public static readonly Error OrderConcurrencyConflict = Error.Conflict(
        "Orders.OrderConcurrencyConflict",
        "This order was modified concurrently. Reload and try again.");

    public static readonly Error VariantsModuleDisabled = Error.Validation(
        "Orders.VariantsModuleDisabled",
        "The variants module is disabled for this store.");

    public static readonly Error ShippingModuleDisabled = Error.Validation(
        "Orders.ShippingModuleDisabled",
        "The shipping module is disabled for this store.");

    public static readonly Error CampaignNotFound = Error.NotFound(
        "Orders.CampaignNotFound",
        "The requested campaign was not found.");

    public static readonly Error CampaignInvalidWindow = Error.Validation(
        "Orders.CampaignInvalidWindow",
        "Campaign end date must be after start date.");

    public static readonly Error CampaignNoLongerActive = Error.Conflict(
        "Orders.CampaignNoLongerActive",
        "The applied campaign is no longer active or has expired.");

    public static readonly Error CustomerNotFound = Error.NotFound(
        "Orders.CustomerNotFound",
        "The requested store customer was not found.");

    public static readonly Error OrderReturnNotFound = Error.NotFound(
        "Orders.OrderReturnNotFound",
        "The requested order return was not found.");

    public static readonly Error OrderReturnNotEligible = Error.Validation(
        "Orders.OrderReturnNotEligible",
        "Only completed orders are eligible for returns.");

    public static readonly Error OrderReturnItemNotFound = Error.NotFound(
        "Orders.OrderReturnItemNotFound",
        "One or more requested return items do not belong to this order.");

    public static readonly Error OrderReturnQuantityExceeded = Error.Validation(
        "Orders.OrderReturnQuantityExceeded",
        "The requested return quantity exceeds the remaining returnable quantity for an order item.");

    public static readonly Error InvalidOrderReturnStatusTransition = Error.Validation(
        "Orders.InvalidOrderReturnStatusTransition",
        "The requested order return status transition is not allowed.");

    public static readonly Error OrderReturnConcurrencyConflict = Error.Conflict(
        "Orders.OrderReturnConcurrencyConflict",
        "This order return was modified concurrently. Reload and try again.");
}
