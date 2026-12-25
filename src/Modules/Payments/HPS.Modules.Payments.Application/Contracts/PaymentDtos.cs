namespace HPS.Modules.Payments.Application.Contracts;

public sealed record PlatformPaymentConfigDto(
    string Provider,
    decimal CommissionPercent,
    string? MerchantId,
    bool HasApiKey,
    bool HasSecretKey,
    bool HasWebhookSecret,
    bool IsSandboxMode,
    string? DefaultInstructions,
    DateTime? UpdatedAtUtc,
    string? MaskedApiKey = null,
    string? MaskedSecretKey = null,
    string? MaskedWebhookSecret = null);

public sealed record MerchantPaymentConfigDto(
    Guid TenantId,
    bool CashOnDeliveryEnabled,
    bool ManualTransferEnabled,
    bool OnlineCardEnabled,
    string? CustomMerchantId,
    bool HasCustomApiKey,
    string? PaymentInstructions,
    DateTime? UpdatedAtUtc,
    string? MaskedCustomApiKey = null);

public sealed record PaymentCardDto(
    Guid Id,
    string OwnerScope,
    Guid? TenantId,
    string BankName,
    string CardHolderName,
    string CardNumber,
    string Last4,
    string? Iban,
    string Currency,
    bool IsDefault,
    bool IsActive,
    DateTime CreatedAtUtc);

public sealed record PaymentTransactionDto(
    Guid Id,
    Guid TenantId,
    Guid OrderId,
    string OrderNumber,
    string Provider,
    int PaymentMethod,
    decimal GrossAmount,
    decimal PlatformFeeAmount,
    decimal MerchantNetAmount,
    string Currency,
    Guid? DestinationCardId,
    string? DestinationBankName,
    string? DestinationCardNumber,
    string? DestinationCardHolder,
    string Status,
    DateTime? PaidAtUtc,
    DateTime CreatedAtUtc);

public sealed record PaymentSummaryDto(
    decimal TotalGross,
    decimal TotalPlatformFees,
    decimal TotalMerchantNet,
    int TotalCount,
    int PaidCount,
    int PendingCount,
    string Currency);

public sealed record PaymentTransactionsPageDto(
    IReadOnlyList<PaymentTransactionDto> Items,
    int TotalCount,
    int Page,
    int PageSize,
    PaymentSummaryDto Summary);

public sealed record StorefrontPaymentCardDto(
    Guid Id,
    string BankName,
    string CardHolderName,
    string CardNumber,
    string? Iban,
    string Currency);

public sealed record StorefrontPaymentOptionsDto(
    bool CashOnDeliveryEnabled,
    bool ManualTransferEnabled,
    bool OnlineCardEnabled,
    string ActiveProvider,
    string? PaymentInstructions,
    IReadOnlyList<StorefrontPaymentCardDto> Cards);
