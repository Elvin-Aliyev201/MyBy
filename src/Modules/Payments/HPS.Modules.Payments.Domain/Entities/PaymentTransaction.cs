using HPS.BuildingBlocks.Domain.Primitives;
using HPS.Modules.Payments.Domain.Enums;

namespace HPS.Modules.Payments.Domain.Entities;

public sealed class PaymentTransaction : AggregateRoot, IAuditableEntity
{
    private PaymentTransaction()
    {
    }

    private PaymentTransaction(
        Guid id,
        Guid tenantId,
        Guid orderId,
        string orderNumber,
        PaymentGatewayProvider provider,
        int paymentMethod,
        decimal grossAmount,
        decimal platformFeeAmount,
        decimal merchantNetAmount,
        string currency,
        Guid? destinationCardId,
        string? destinationBankName,
        string? destinationCardNumber,
        string? destinationCardHolder,
        PaymentTransactionStatus status,
        DateTime? paidAtUtc)
        : base(id)
    {
        TenantId = tenantId;
        OrderId = orderId;
        OrderNumber = orderNumber.Trim();
        Provider = provider;
        PaymentMethod = paymentMethod;
        GrossAmount = grossAmount;
        PlatformFeeAmount = platformFeeAmount;
        MerchantNetAmount = merchantNetAmount;
        Currency = currency.Trim().ToUpperInvariant();
        DestinationCardId = destinationCardId;
        DestinationBankName = destinationBankName;
        DestinationCardNumber = destinationCardNumber;
        DestinationCardHolder = destinationCardHolder;
        Status = status;
        PaidAtUtc = paidAtUtc;
    }

    public Guid TenantId { get; private set; }
    public Guid OrderId { get; private set; }
    public string OrderNumber { get; private set; } = string.Empty;
    public PaymentGatewayProvider Provider { get; private set; }
    public int PaymentMethod { get; private set; }
    public decimal GrossAmount { get; private set; }
    public decimal PlatformFeeAmount { get; private set; }
    public decimal MerchantNetAmount { get; private set; }
    public string Currency { get; private set; } = "AZN";
    public Guid? DestinationCardId { get; private set; }
    public string? DestinationBankName { get; private set; }
    public string? DestinationCardNumber { get; private set; }
    public string? DestinationCardHolder { get; private set; }
    public PaymentTransactionStatus Status { get; private set; }
    public DateTime? PaidAtUtc { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static PaymentTransaction Create(
        Guid tenantId,
        Guid orderId,
        string orderNumber,
        PaymentGatewayProvider provider,
        int paymentMethod,
        decimal grossAmount,
        decimal platformFeeAmount,
        decimal merchantNetAmount,
        string currency,
        Guid? destinationCardId,
        string? destinationBankName,
        string? destinationCardNumber,
        string? destinationCardHolder,
        PaymentTransactionStatus status,
        DateTime? paidAtUtc) =>
        new(
            Guid.NewGuid(),
            tenantId,
            orderId,
            orderNumber,
            provider,
            paymentMethod,
            grossAmount,
            platformFeeAmount,
            merchantNetAmount,
            currency,
            destinationCardId,
            destinationBankName,
            destinationCardNumber,
            destinationCardHolder,
            status,
            paidAtUtc);

    public void MarkPaid(DateTime utcNow)
    {
        Status = PaymentTransactionStatus.Paid;
        PaidAtUtc = utcNow;
    }

    public void MarkFailed()
    {
        Status = PaymentTransactionStatus.Failed;
    }
}
