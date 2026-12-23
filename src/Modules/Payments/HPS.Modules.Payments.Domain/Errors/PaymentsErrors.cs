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
}
