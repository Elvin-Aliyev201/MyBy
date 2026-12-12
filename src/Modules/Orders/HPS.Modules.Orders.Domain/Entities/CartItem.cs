using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Orders.Domain.Entities;

public sealed class CartItem : Entity
{
    private CartItem()
    {
    }

    private CartItem(
        Guid id,
        Guid cartId,
        Guid productId,
        string productTitleSnapshot,
        string skuSnapshot,
        int quantity,
        decimal unitPriceSnapshot,
        string currency)
        : base(id)
    {
        CartId = cartId;
        ProductId = productId;
        ProductTitleSnapshot = productTitleSnapshot;
        SkuSnapshot = skuSnapshot;
        Quantity = quantity;
        UnitPriceSnapshot = unitPriceSnapshot;
        Currency = currency;
    }

    public Guid CartId { get; private set; }
    public Guid ProductId { get; private set; }
    public string ProductTitleSnapshot { get; private set; } = string.Empty;
    public string SkuSnapshot { get; private set; } = string.Empty;
    public int Quantity { get; private set; }
    public decimal UnitPriceSnapshot { get; private set; }
    public string Currency { get; private set; } = string.Empty;

    public decimal LineTotal => UnitPriceSnapshot * Quantity;

    public static CartItem Create(
        Guid cartId,
        Guid productId,
        string productTitleSnapshot,
        string skuSnapshot,
        int quantity,
        decimal unitPriceSnapshot,
        string currency)
    {
        if (cartId == Guid.Empty)
        {
            throw new ArgumentException("Cart id cannot be empty.", nameof(cartId));
        }

        if (productId == Guid.Empty)
        {
            throw new ArgumentException("Product id cannot be empty.", nameof(productId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(productTitleSnapshot);
        ArgumentException.ThrowIfNullOrWhiteSpace(skuSnapshot);
        ArgumentException.ThrowIfNullOrWhiteSpace(currency);

        if (quantity < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(quantity));
        }

        if (unitPriceSnapshot < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(unitPriceSnapshot));
        }

        return new CartItem(
            Guid.NewGuid(),
            cartId,
            productId,
            productTitleSnapshot.Trim(),
            skuSnapshot.Trim(),
            quantity,
            unitPriceSnapshot,
            currency.Trim().ToUpperInvariant());
    }

    internal void Update(
        string title,
        string sku,
        int quantity,
        decimal unitPrice,
        string currency)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(title);
        ArgumentException.ThrowIfNullOrWhiteSpace(sku);
        ArgumentException.ThrowIfNullOrWhiteSpace(currency);

        if (quantity < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(quantity));
        }

        if (unitPrice < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(unitPrice));
        }

        ProductTitleSnapshot = title.Trim();
        SkuSnapshot = sku.Trim();
        Quantity = quantity;
        UnitPriceSnapshot = unitPrice;
        Currency = currency.Trim().ToUpperInvariant();
    }
}
