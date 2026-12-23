namespace HPS.Modules.Payments.Domain.Enums;

public enum PaymentGatewayProvider
{
    CardTransfer = 1,
    Sandbox = 2,
    KapitalBank = 3,
    Epoint = 4,
    Stripe = 5
}

public enum PaymentOwnerScope
{
    Platform = 1,
    Tenant = 2
}

public enum PaymentTransactionStatus
{
    Pending = 1,
    Paid = 2,
    Failed = 3,
    Refunded = 4
}
