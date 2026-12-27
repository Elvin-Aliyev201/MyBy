using HPS.BuildingBlocks.Domain.Primitives;
using HPS.Modules.Payments.Domain.Enums;

namespace HPS.Modules.Payments.Domain.Entities;

public sealed class PlatformPaymentConfig : AggregateRoot, IAuditableEntity
{
    private PlatformPaymentConfig()
    {
    }

    private PlatformPaymentConfig(Guid id)
        : base(id)
    {
        Provider = PaymentGatewayProvider.CardTransfer;
        CommissionPercent = 0m;
        IsSandboxMode = true;
    }

    public PaymentGatewayProvider Provider { get; private set; }
    public decimal CommissionPercent { get; private set; }
    public string? MerchantId { get; private set; }
    public string? ApiKey { get; private set; }
    public string? SecretKey { get; private set; }
    public string? WebhookSecret { get; private set; }
    public bool IsSandboxMode { get; private set; }
    public string? DefaultInstructions { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static PlatformPaymentConfig CreateDefault() => new(Guid.NewGuid());

    public void Update(
        PaymentGatewayProvider provider,
        decimal commissionPercent,
        string? merchantId,
        string? apiKey,
        string? secretKey,
        string? webhookSecret,
        bool isSandboxMode,
        string? defaultInstructions)
    {
        Provider = provider;
        CommissionPercent = Math.Clamp(commissionPercent, 0m, 100m);
        MerchantId = NormalizeOptional(merchantId);
        if (!string.IsNullOrWhiteSpace(apiKey) && !apiKey.Contains('•'))
        {
            ApiKey = apiKey.Trim();
        }
        if (!string.IsNullOrWhiteSpace(secretKey) && !secretKey.Contains('•'))
        {
            SecretKey = secretKey.Trim();
        }
        if (!string.IsNullOrWhiteSpace(webhookSecret) && !webhookSecret.Contains('•'))
        {
            WebhookSecret = webhookSecret.Trim();
        }
        IsSandboxMode = isSandboxMode;
        DefaultInstructions = NormalizeOptional(defaultInstructions);
    }

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
