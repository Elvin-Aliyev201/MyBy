using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Payments.Application.Contracts;

namespace HPS.Modules.Payments.Application.Abstractions;

public interface IPaymentsService
{
    Task<Result<PlatformPaymentConfigDto>> GetPlatformConfigAsync(CancellationToken cancellationToken = default);
    Task<Result<PlatformPaymentConfigDto>> UpdatePlatformConfigAsync(UpdatePlatformPaymentConfigCommand command, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<PaymentCardDto>>> GetPlatformCardsAsync(CancellationToken cancellationToken = default);
    Task<Result<PaymentCardDto>> CreatePlatformCardAsync(CreatePlatformCardCommand command, CancellationToken cancellationToken = default);
    Task<Result<PaymentCardDto>> UpdatePlatformCardAsync(UpdatePlatformCardCommand command, CancellationToken cancellationToken = default);
    Task<Result> DeletePlatformCardAsync(Guid cardId, CancellationToken cancellationToken = default);
    Task<Result> SetDefaultPlatformCardAsync(Guid cardId, CancellationToken cancellationToken = default);
    Task<Result<PaymentTransactionsPageDto>> GetPlatformTransactionsAsync(int page, int pageSize, CancellationToken cancellationToken = default);

    Task<Result<MerchantPaymentConfigDto>> GetMerchantConfigAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<Result<MerchantPaymentConfigDto>> UpdateMerchantConfigAsync(UpdateMerchantPaymentConfigCommand command, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<PaymentCardDto>>> GetMerchantCardsAsync(Guid tenantId, CancellationToken cancellationToken = default);
    Task<Result<PaymentCardDto>> CreateMerchantCardAsync(CreateMerchantCardCommand command, CancellationToken cancellationToken = default);
    Task<Result<PaymentCardDto>> UpdateMerchantCardAsync(UpdateMerchantCardCommand command, CancellationToken cancellationToken = default);
    Task<Result> DeleteMerchantCardAsync(Guid tenantId, Guid cardId, CancellationToken cancellationToken = default);
    Task<Result> SetDefaultMerchantCardAsync(Guid tenantId, Guid cardId, CancellationToken cancellationToken = default);
    Task<Result<PaymentTransactionsPageDto>> GetMerchantTransactionsAsync(Guid tenantId, int page, int pageSize, CancellationToken cancellationToken = default);
    Task<Result<PaymentTransactionDto>> MarkMerchantTransactionPaidAsync(Guid tenantId, Guid transactionId, CancellationToken cancellationToken = default);

    Task<Result<StorefrontPaymentOptionsDto>> GetStorefrontOptionsAsync(string slug, CancellationToken cancellationToken = default);
    Task<Result<PaymentTransactionDto>> RecordStorefrontPaymentAsync(RecordStorefrontPaymentCommand command, CancellationToken cancellationToken = default);
}
