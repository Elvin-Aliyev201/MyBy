namespace HPS.Modules.Payments.Presentation.Requests;

public sealed record UpdatePlatformPaymentConfigRequest(
    string Provider,
    decimal CommissionPercent,
    string? MerchantId,
    string? ApiKey,
    string? SecretKey,
    string? WebhookSecret,
    bool IsSandboxMode,
    string? DefaultInstructions);

public sealed record UpdateMerchantPaymentConfigRequest(
    bool CashOnDeliveryEnabled,
    bool ManualTransferEnabled,
    bool OnlineCardEnabled,
    string? CustomMerchantId,
    string? CustomApiKey,
    string? PaymentInstructions);

public sealed record UpsertPaymentCardRequest(
    string BankName,
    string CardHolderName,
    string CardNumber,
    string? Iban,
    string Currency = "AZN",
    bool IsDefault = false,
    bool IsActive = true);

public sealed record RecordStorefrontPaymentRequest(
    Guid OrderId,
    string OrderNumber,
    int PaymentMethod,
    decimal GrossAmount,
    string Currency,
    Guid? CardId = null,
    bool MarkAsPaid = false);
