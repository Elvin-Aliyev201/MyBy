using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Payments.Application.Contracts;

public sealed record GetPlatformPaymentConfigQuery : IQuery<PlatformPaymentConfigDto>;

public sealed record UpdatePlatformPaymentConfigCommand(
    string Provider,
    decimal CommissionPercent,
    string? MerchantId,
    string? ApiKey,
    string? SecretKey,
    string? WebhookSecret,
    bool IsSandboxMode,
    string? DefaultInstructions) : ICommand<PlatformPaymentConfigDto>;

public sealed record GetPlatformCardsQuery : IQuery<IReadOnlyList<PaymentCardDto>>;

public sealed record CreatePlatformCardCommand(
    string BankName,
    string CardHolderName,
    string CardNumber,
    string? Iban,
    string Currency,
    bool IsDefault,
    bool IsActive) : ICommand<PaymentCardDto>;

public sealed record UpdatePlatformCardCommand(
    Guid CardId,
    string BankName,
    string CardHolderName,
    string CardNumber,
    string? Iban,
    string Currency,
    bool IsActive) : ICommand<PaymentCardDto>;

public sealed record DeletePlatformCardCommand(Guid CardId) : ICommand;

public sealed record SetDefaultPlatformCardCommand(Guid CardId) : ICommand;

public sealed record GetPlatformTransactionsQuery(int Page = 1, int PageSize = 20)
    : IQuery<PaymentTransactionsPageDto>;

public sealed record GetMerchantPaymentConfigQuery(Guid TenantId) : IQuery<MerchantPaymentConfigDto>;

public sealed record UpdateMerchantPaymentConfigCommand(
    Guid TenantId,
    bool CashOnDeliveryEnabled,
    bool ManualTransferEnabled,
    bool OnlineCardEnabled,
    string? CustomMerchantId,
    string? CustomApiKey,
    string? PaymentInstructions) : ICommand<MerchantPaymentConfigDto>;

public sealed record GetMerchantCardsQuery(Guid TenantId) : IQuery<IReadOnlyList<PaymentCardDto>>;

public sealed record CreateMerchantCardCommand(
    Guid TenantId,
    string BankName,
    string CardHolderName,
    string CardNumber,
    string? Iban,
    string Currency,
    bool IsDefault,
    bool IsActive) : ICommand<PaymentCardDto>;

public sealed record UpdateMerchantCardCommand(
    Guid TenantId,
    Guid CardId,
    string BankName,
    string CardHolderName,
    string CardNumber,
    string? Iban,
    string Currency,
    bool IsActive) : ICommand<PaymentCardDto>;

public sealed record DeleteMerchantCardCommand(Guid TenantId, Guid CardId) : ICommand;

public sealed record SetDefaultMerchantCardCommand(Guid TenantId, Guid CardId) : ICommand;

public sealed record GetMerchantTransactionsQuery(Guid TenantId, int Page = 1, int PageSize = 20)
    : IQuery<PaymentTransactionsPageDto>;

public sealed record MarkMerchantTransactionPaidCommand(Guid TenantId, Guid TransactionId)
    : ICommand<PaymentTransactionDto>;

public sealed record GetStorefrontPaymentOptionsQuery(string Slug) : IQuery<StorefrontPaymentOptionsDto>;

public sealed record RecordStorefrontPaymentCommand(
    string Slug,
    Guid OrderId,
    string OrderNumber,
    int PaymentMethod,
    decimal GrossAmount,
    string Currency,
    Guid? CardId,
    bool MarkAsPaid) : ICommand<PaymentTransactionDto>;
