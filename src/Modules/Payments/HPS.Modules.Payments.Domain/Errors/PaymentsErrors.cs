using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Payments.Domain.Errors;

public static class PaymentsErrors
{
    public static readonly Error CardNotFound = Error.NotFound(
        "Payments.CardNotFound",
        "The requested payment card was not found.");

    public static readonly Error InvalidCardNumber = Error.Validation(
        "Payments.InvalidCardNumber",
        "Card number must contain between 12 and 19 digits.");

    public static readonly Error TransactionNotFound = Error.NotFound(
        "Payments.TransactionNotFound",
        "The requested payment transaction was not found.");

    public static readonly Error TenantNotFound = Error.NotFound(
        "Payments.TenantNotFound",
        "The requested store was not found.");

    public static readonly Error StoreNotFound = Error.NotFound(
        "Payments.StoreNotFound",
        "The requested storefront was not found.");

    public static readonly Error AccessDenied = Error.Forbidden(
        "Payments.AccessDenied",
        "You do not have permission to manage payments for this store.");

    public static readonly Error InvalidAmount = Error.Validation(
        "Payments.InvalidAmount",
        "Payment amount must be greater than zero.");

    public static readonly Error InvalidOrderNumber = Error.Validation(
        "Payments.InvalidOrderNumber",
        "Order number is required.");

    public static readonly Error GatewayProviderNotFound = Error.NotFound(
        "Payments.GatewayProviderNotFound",
        "The requested payment gateway provider is not registered.");

    public static readonly Error InvalidWebhookSignature = Error.Validation(
        "Payments.InvalidWebhookSignature",
        "The payment webhook signature could not be verified.");

    public static readonly Error GatewayOperationNotSupported = Error.Validation(
        "Payments.GatewayOperationNotSupported",
        "This operation is not supported by the selected payment gateway provider.");
}
