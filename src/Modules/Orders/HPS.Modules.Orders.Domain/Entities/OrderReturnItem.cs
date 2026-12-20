using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Orders.Domain.Entities;

public sealed class OrderReturnItem : Entity
{
    private OrderReturnItem()
    {
    }

    private OrderReturnItem(
        Guid id,
        Guid orderReturnId,
        Guid orderItemId,
        Guid productId,
        Guid? variantId,
        string productTitleSnapshot,
        string skuSnapshot,
        string? variantNameSnapshot,
        int quantity,
        decimal unitPrice)
        : base(id)
    {
        OrderReturnId = orderReturnId;
        OrderItemId = orderItemId;
        ProductId = productId;
        VariantId = variantId;
        ProductTitleSnapshot = productTitleSnapshot;
        SkuSnapshot = skuSnapshot;
        VariantNameSnapshot = variantNameSnapshot;
        Quantity = quantity;
        UnitPrice = Math.Round(unitPrice, 2, MidpointRounding.AwayFromZero);
        LineRefundAmount = Math.Round(UnitPrice * quantity, 2, MidpointRounding.AwayFromZero);
    }

    public Guid OrderReturnId { get; private set; }
    public Guid OrderItemId { get; private set; }
    public Guid ProductId { get; private set; }
    public Guid? VariantId { get; private set; }
    public string ProductTitleSnapshot { get; private set; } = string.Empty;
    public string SkuSnapshot { get; private set; } = string.Empty;
    public string? VariantNameSnapshot { get; private set; }
    public int Quantity { get; private set; }
    public decimal UnitPrice { get; private set; }
    public decimal LineRefundAmount { get; private set; }

    public static OrderReturnItem Create(
        Guid orderReturnId,
        Guid orderItemId,
        Guid productId,
        Guid? variantId,
        string productTitleSnapshot,
        string skuSnapshot,
        string? variantNameSnapshot,
        int quantity,
        decimal unitPrice)
    {
        if (orderReturnId == Guid.Empty)
        {
            throw new ArgumentException("Order return id cannot be empty.", nameof(orderReturnId));
        }

        if (orderItemId == Guid.Empty)
        {
            throw new ArgumentException("Order item id cannot be empty.", nameof(orderItemId));
        }

        if (productId == Guid.Empty)
        {
            throw new ArgumentException("Product id cannot be empty.", nameof(productId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(productTitleSnapshot);
        ArgumentException.ThrowIfNullOrWhiteSpace(skuSnapshot);

        if (quantity < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(quantity));
        }

        if (unitPrice < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(unitPrice));
        }

        var normalizedVariantId = variantId == Guid.Empty ? null : variantId;
        var normalizedVariantName = string.IsNullOrWhiteSpace(variantNameSnapshot)
            ? null
            : variantNameSnapshot.Trim();

        return new OrderReturnItem(
            Guid.NewGuid(),
            orderReturnId,
            orderItemId,
            productId,
            normalizedVariantId,
            productTitleSnapshot.Trim(),
            skuSnapshot.Trim(),
            normalizedVariantName,
            quantity,
            unitPrice);
    }
}
