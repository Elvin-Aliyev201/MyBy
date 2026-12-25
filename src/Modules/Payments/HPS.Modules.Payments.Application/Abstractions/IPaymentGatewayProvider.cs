using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Payments.Application.Abstractions;

public sealed record GatewayInitiationRequest(
    Guid TransactionId,
    Guid OrderId,
    string OrderNumber,
    decimal Amount,
    string Currency,
    string? ReturnUrl,
    string? CallbackUrl,
    IReadOnlyDictionary<string, string>? Metadata = null);

public sealed record GatewayInitiationResult(
    string ProviderKey,
    string? ExternalTransactionId,
    string? RedirectUrl,
    string Status,
    bool RequiresManualConfirmation);

public sealed record GatewayWebhookRequest(
    string RawBody,
    IReadOnlyDictionary<string, string> Headers);

public sealed record GatewayWebhookResult(
    string ProviderKey,
    string? ExternalTransactionId,
    string? OrderNumber,
    string Status,
    bool IsVerified,
    string? FailureReason = null);

public sealed record GatewayRefundRequest(
    string ExternalTransactionId,
    decimal Amount,
    string Currency,
    string? Reason = null);

public sealed record GatewayRefundResult(
    string ProviderKey,
    string? RefundTransactionId,
    string Status,
    bool Succeeded);

public sealed record GatewayStatusResult(
    string ProviderKey,
    string ExternalTransactionId,
    string Status,
    DateTime? PaidAtUtc = null);

public interface IPaymentGatewayProvider
{
    string ProviderKey { get; }

    Task<Result<GatewayInitiationResult>> InitiateAsync(
        GatewayInitiationRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<GatewayWebhookResult>> VerifyWebhookAsync(
        GatewayWebhookRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<GatewayRefundResult>> RefundAsync(
        GatewayRefundRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<GatewayStatusResult>> GetStatusAsync(
        string externalTransactionId,
        CancellationToken cancellationToken = default);
}
