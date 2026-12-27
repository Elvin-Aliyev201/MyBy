using HPS.BuildingBlocks.Domain.Primitives;
using HPS.Modules.Payments.Domain.Enums;

namespace HPS.Modules.Payments.Domain.Entities;

public sealed class PaymentCard : AggregateRoot, IAuditableEntity
{
    private PaymentCard()
    {
    }

    private PaymentCard(
        Guid id,
        PaymentOwnerScope ownerScope,
        Guid? tenantId,
        string bankName,
        string cardHolderName,
        string formattedCardNumber,
        string last4,
        string? iban,
        string currency,
        bool isDefault,
        bool isActive)
        : base(id)
    {
        OwnerScope = ownerScope;
        TenantId = tenantId;
        BankName = bankName;
        CardHolderName = cardHolderName;
        CardNumber = formattedCardNumber;
        Last4 = last4;
        Iban = iban;
        Currency = currency;
        IsDefault = isDefault;
        IsActive = isActive;
    }

    public PaymentOwnerScope OwnerScope { get; private set; }
    public Guid? TenantId { get; private set; }
    public string BankName { get; private set; } = string.Empty;
    public string CardHolderName { get; private set; } = string.Empty;
    public string CardNumber { get; private set; } = string.Empty;
    public string Last4 { get; private set; } = string.Empty;
    public string? Iban { get; private set; }
    public string Currency { get; private set; } = "AZN";
    public bool IsDefault { get; private set; }
    public bool IsActive { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static PaymentCard Create(
        PaymentOwnerScope ownerScope,
        Guid? tenantId,
        string bankName,
        string cardHolderName,
        string rawCardNumber,
        string? iban,
        string currency,
        bool isDefault,
        bool isActive = true)
    {
        var (formatted, last4) = NormalizeCardNumber(rawCardNumber);
        var normalizedCurrency = string.IsNullOrWhiteSpace(currency) ? "AZN" : currency.Trim().ToUpperInvariant();
        return new PaymentCard(
            Guid.NewGuid(),
            ownerScope,
            ownerScope == PaymentOwnerScope.Platform ? null : tenantId,
            bankName.Trim(),
            cardHolderName.Trim(),
            formatted,
            last4,
            string.IsNullOrWhiteSpace(iban) ? null : iban.Trim().ToUpperInvariant(),
            normalizedCurrency,
            isDefault,
            isActive);
    }

    public void Update(
        string bankName,
        string cardHolderName,
        string rawCardNumber,
        string? iban,
        string currency,
        bool isActive)
    {
        var (formatted, last4) = NormalizeCardNumber(rawCardNumber);
        BankName = bankName.Trim();
        CardHolderName = cardHolderName.Trim();
        CardNumber = formatted;
        Last4 = last4;
        Iban = string.IsNullOrWhiteSpace(iban) ? null : iban.Trim().ToUpperInvariant();
        Currency = string.IsNullOrWhiteSpace(currency) ? "AZN" : currency.Trim().ToUpperInvariant();
        IsActive = isActive;
    }

    public void SetDefault(bool isDefault)
    {
        IsDefault = isDefault;
    }

    public static string ExtractDigits(string raw)
    {
        if (string.IsNullOrWhiteSpace(raw))
        {
            return string.Empty;
        }

        return new string(raw.Where(char.IsDigit).ToArray());
    }

    private static (string Formatted, string Last4) NormalizeCardNumber(string rawCardNumber)
    {
        var digits = ExtractDigits(rawCardNumber);
        if (digits.Length < 12 || digits.Length > 19)
        {
            throw new ArgumentException("Card number must contain between 12 and 19 digits.", nameof(rawCardNumber));
        }

        var chunks = Enumerable.Range(0, (digits.Length + 3) / 4)
            .Select(i => digits.Substring(i * 4, Math.Min(4, digits.Length - i * 4)));
        return (string.Join(' ', chunks), digits[^4..]);
    }
}
