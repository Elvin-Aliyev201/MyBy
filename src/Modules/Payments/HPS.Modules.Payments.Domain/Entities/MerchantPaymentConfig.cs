using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Payments.Domain.Entities;

public sealed class MerchantPaymentConfig : AggregateRoot, IAuditableEntity
{
    private MerchantPaymentConfig()
    {
    }

    private MerchantPaymentConfig(Guid id, Guid tenantId)
        : base(id)
    {
        TenantId = tenantId;
        CashOnDeliveryEnabled = true;
        ManualTransferEnabled = true;
        OnlineCardEnabled = true;
    }

    public Guid TenantId { get; private set; }
    public bool CashOnDeliveryEnabled { get; private set; }
    public bool ManualTransferEnabled { get; private set; }
    public bool OnlineCardEnabled { get; private set; }
    public string? CustomMerchantId { get; private set; }
    public string? CustomApiKey { get; private set; }
    public string? PaymentInstructions { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static MerchantPaymentConfig CreateDefault(Guid tenantId)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        return new MerchantPaymentConfig(Guid.NewGuid(), tenantId);
    }

    public void Update(
        bool cashOnDeliveryEnabled,
        bool manualTransferEnabled,
        bool onlineCardEnabled,
        string? customMerchantId,
        string? customApiKey,
        string? paymentInstructions)
    {
        CashOnDeliveryEnabled = cashOnDeliveryEnabled;
        ManualTransferEnabled = manualTransferEnabled;
        OnlineCardEnabled = onlineCardEnabled;
        CustomMerchantId = NormalizeOptional(customMerchantId);
        if (!string.IsNullOrWhiteSpace(customApiKey) && !customApiKey.Contains('•'))
        {
            CustomApiKey = customApiKey.Trim();
        }
        PaymentInstructions = NormalizeOptional(paymentInstructions);
    }

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
