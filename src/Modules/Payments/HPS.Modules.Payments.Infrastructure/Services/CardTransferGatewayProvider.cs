using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Payments.Application.Abstractions;
using HPS.Modules.Payments.Domain.Enums;
using HPS.Modules.Payments.Domain.Errors;

namespace HPS.Modules.Payments.Infrastructure.Services;

internal sealed class CardTransferGatewayProvider : IPaymentGatewayProvider
{
    public string ProviderKey => nameof(PaymentGatewayProvider.CardTransfer);

    public Task<Result<GatewayInitiationResult>> InitiateAsync(
        GatewayInitiationRequest request,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var result = new GatewayInitiationResult(
            ProviderKey,
            request.TransactionId.ToString("N"),
            null,
            nameof(PaymentTransactionStatus.Pending),
            true);

        return Task.FromResult(Result.Success(result));
    }

    public Task<Result<GatewayWebhookResult>> VerifyWebhookAsync(
        GatewayWebhookRequest request,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        return Task.FromResult(Result.Failure<GatewayWebhookResult>(PaymentsErrors.GatewayOperationNotSupported));
    }

    public Task<Result<GatewayRefundResult>> RefundAsync(
        GatewayRefundRequest request,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        return Task.FromResult(Result.Failure<GatewayRefundResult>(PaymentsErrors.GatewayOperationNotSupported));
    }

    public Task<Result<GatewayStatusResult>> GetStatusAsync(
        string externalTransactionId,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var result = new GatewayStatusResult(
            ProviderKey,
            externalTransactionId,
            nameof(PaymentTransactionStatus.Pending));

        return Task.FromResult(Result.Success(result));
    }
}
