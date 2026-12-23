using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Orders.Domain.Entities;

public sealed class OrderItem : Entity
{
    private OrderItem()
    {
    }

    private OrderItem(
        Guid id,
        Guid orderId,
        Guid productId,
        Guid? variantId,
        string? variantNameSnapshot,
        string productTitleSnapshot,
        string skuSnapshot,
        string attributesSnapshotJson,
        int quantity,
        decimal unitPrice)
        : base(id)
    {
        OrderId = orderId;
        ProductId = productId;
        VariantId = variantId;
        VariantNameSnapshot = variantNameSnapshot;
        ProductTitleSnapshot = productTitleSnapshot;
        SkuSnapshot = skuSnapshot;
        AttributesSnapshotJson = attributesSnapshotJson;
        Quantity = quantity;
        UnitPrice = Math.Round(unitPrice, 2, MidpointRounding.AwayFromZero);
        LineTotal = Math.Round(UnitPrice * quantity, 2, MidpointRounding.AwayFromZero);
    }

    public Guid OrderId { get; private set; }
    public Guid ProductId { get; private set; }
    public Guid? VariantId { get; private set; }
    public string? VariantNameSnapshot { get; private set; }
    public string ProductTitleSnapshot { get; private set; } = string.Empty;
    public string SkuSnapshot { get; private set; } = string.Empty;
    public string AttributesSnapshotJson { get; private set; } = string.Empty;
    public int Quantity { get; private set; }
    public decimal UnitPrice { get; private set; }
    public decimal LineTotal { get; private set; }

    public static OrderItem Create(
        Guid orderId,
        Guid productId,
        string productTitleSnapshot,
        string skuSnapshot,
        string attributesSnapshotJson,
        int quantity,
        decimal unitPrice,
        Guid? variantId = null,
        string? variantNameSnapshot = null)
    {
        if (orderId == Guid.Empty)
        {
            throw new ArgumentException("Order id cannot be empty.", nameof(orderId));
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

        return new OrderItem(
            Guid.NewGuid(),
            orderId,
            productId,
            normalizedVariantId,
            normalizedVariantName,
            productTitleSnapshot.Trim(),
            skuSnapshot.Trim(),
            string.IsNullOrWhiteSpace(attributesSnapshotJson) ? "[]" : attributesSnapshotJson,
            quantity,
            unitPrice);
    }
}
