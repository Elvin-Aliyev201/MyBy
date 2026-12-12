using HPS.BuildingBlocks.Domain.Primitives;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Domain.Enums;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Domain.Entities;

public sealed class Cart : AggregateRoot, IAuditableEntity
{
    private readonly List<CartItem> _items = [];

    private Cart()
    {
    }

    private Cart(
        Guid id,
        Guid tenantId,
        string sessionToken,
        DateTime expiresAtUtc)
        : base(id)
    {
        TenantId = tenantId;
        SessionToken = sessionToken.Trim();
        Status = CartStatus.Active;
        ExpiresAtUtc = expiresAtUtc;
    }

    public Guid TenantId { get; private set; }
    public string SessionToken { get; private set; } = string.Empty;
    public CartStatus Status { get; private set; }
    public DateTime ExpiresAtUtc { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public IReadOnlyCollection<CartItem> Items => _items.AsReadOnly();

    public decimal TotalAmount => _items.Sum(i => i.UnitPriceSnapshot * i.Quantity);

    public string? Currency => _items.FirstOrDefault()?.Currency;

    public static Cart Create(Guid tenantId, string sessionToken, DateTime expiresAtUtc)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(sessionToken);

        return new Cart(Guid.NewGuid(), tenantId, sessionToken, expiresAtUtc);
    }

    public Result AddOrUpdateItem(
        Guid productId,
        string productTitleSnapshot,
        string skuSnapshot,
        int quantity,
        decimal unitPriceSnapshot,
        string currency)
    {
        var normalizedCurrency = currency.Trim().ToUpperInvariant();
        var existing = _items.FirstOrDefault(i => i.ProductId == productId);

        if (_items.Any(i => i.ProductId != productId && !string.Equals(i.Currency, normalizedCurrency, StringComparison.OrdinalIgnoreCase)))
        {
            return OrdersErrors.CurrencyMismatch;
        }

        if (existing is not null)
        {
            existing.Update(productTitleSnapshot, skuSnapshot, quantity, unitPriceSnapshot, normalizedCurrency);
            return Result.Success();
        }

        _items.Add(CartItem.Create(
            Id,
            productId,
            productTitleSnapshot,
            skuSnapshot,
            quantity,
            unitPriceSnapshot,
            normalizedCurrency));

        return Result.Success();
    }

    public Result UpdateItemQuantity(Guid productId, int quantity)
    {
        var existing = _items.FirstOrDefault(i => i.ProductId == productId);
        if (existing is null)
        {
            return OrdersErrors.CartItemNotFound;
        }

        existing.Update(
            existing.ProductTitleSnapshot,
            existing.SkuSnapshot,
            quantity,
            existing.UnitPriceSnapshot,
            existing.Currency);

        return Result.Success();
    }

    public Result RemoveItem(Guid productId)
    {
        var existing = _items.FirstOrDefault(i => i.ProductId == productId);
        if (existing is null)
        {
            return OrdersErrors.CartItemNotFound;
        }

        _items.Remove(existing);
        return Result.Success();
    }

    public void MarkConverted()
    {
        Status = CartStatus.Converted;
    }

    public void ExtendExpiration(DateTime expiresAtUtc)
    {
        ExpiresAtUtc = expiresAtUtc;
    }
}
