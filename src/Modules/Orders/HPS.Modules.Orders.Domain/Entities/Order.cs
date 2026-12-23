using HPS.BuildingBlocks.Domain.Primitives;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Domain.Enums;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Domain.Entities;

public sealed record OrderItemInput(
    Guid ProductId,
    string ProductTitleSnapshot,
    string SkuSnapshot,
    string AttributesSnapshotJson,
    int Quantity,
    decimal UnitPrice,
    Guid? VariantId = null,
    string? VariantNameSnapshot = null);

public sealed class Order : AggregateRoot, IAuditableEntity
{
    private readonly List<OrderItem> _items = [];

    private Order()
    {
    }

    private Order(
        Guid id,
        Guid tenantId,
        Guid? storeCustomerId,
        Guid? cartId,
        Guid? campaignId,
        string orderNumber,
        string customerName,
        string customerPhone,
        string? customerEmail,
        string shippingAddress,
        string? notes,
        PaymentMethod paymentMethod,
        string currency)
        : base(id)
    {
        TenantId = tenantId;
        StoreCustomerId = storeCustomerId;
        CartId = cartId;
        CampaignId = campaignId;
        OrderNumber = orderNumber;
        CustomerName = customerName;
        CustomerPhone = customerPhone;
        CustomerEmail = customerEmail;
        ShippingAddress = shippingAddress;
        Notes = notes;
        Status = OrderStatus.Pending;
        PaymentMethod = paymentMethod;
        Currency = currency;
    }

    public Guid TenantId { get; private set; }
    public Guid? StoreCustomerId { get; private set; }
    public Guid? CartId { get; private set; }
    public Guid? CampaignId { get; private set; }
    public string OrderNumber { get; private set; } = string.Empty;
    public string CustomerName { get; private set; } = string.Empty;
    public string CustomerPhone { get; private set; } = string.Empty;
    public string? CustomerEmail { get; private set; }
    public string ShippingAddress { get; private set; } = string.Empty;
    public string? Notes { get; private set; }
    public OrderStatus Status { get; private set; }
    public PaymentMethod PaymentMethod { get; private set; }
    public string Currency { get; private set; } = string.Empty;
    public decimal SubtotalAmount { get; private set; }
    public decimal DiscountAmount { get; private set; }
    public string? CouponCode { get; private set; }
    public string? ShippingMethodName { get; private set; }
    public decimal ShippingFee { get; private set; }
    public decimal TotalAmount { get; private set; }
    public byte[] RowVersion { get; private set; } = [];
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public IReadOnlyCollection<OrderItem> Items => _items.AsReadOnly();

    public static Order Create(
        Guid tenantId,
        string orderNumber,
        string customerName,
        string customerPhone,
        string? customerEmail,
        string shippingAddress,
        string? notes,
        PaymentMethod paymentMethod,
        string currency,
        IEnumerable<OrderItemInput> items,
        decimal discountAmount = 0m,
        string? couponCode = null,
        string? shippingMethodName = null,
        decimal shippingFee = 0m,
        Guid? storeCustomerId = null,
        Guid? cartId = null,
        Guid? campaignId = null)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(orderNumber);
        ArgumentException.ThrowIfNullOrWhiteSpace(customerName);
        ArgumentException.ThrowIfNullOrWhiteSpace(customerPhone);
        ArgumentException.ThrowIfNullOrWhiteSpace(shippingAddress);
        ArgumentException.ThrowIfNullOrWhiteSpace(currency);
        ArgumentNullException.ThrowIfNull(items);
        ArgumentOutOfRangeException.ThrowIfNegative(discountAmount);
        ArgumentOutOfRangeException.ThrowIfNegative(shippingFee);

        var normalizedCustomerId = storeCustomerId == Guid.Empty ? null : storeCustomerId;
        var normalizedCartId = cartId == Guid.Empty ? null : cartId;
        var normalizedCampaignId = campaignId == Guid.Empty ? null : campaignId;

        var order = new Order(
            Guid.NewGuid(),
            tenantId,
            normalizedCustomerId,
            normalizedCartId,
            normalizedCampaignId,
            orderNumber.Trim(),
            customerName.Trim(),
            customerPhone.Trim(),
            string.IsNullOrWhiteSpace(customerEmail) ? null : customerEmail.Trim().ToLowerInvariant(),
            shippingAddress.Trim(),
            string.IsNullOrWhiteSpace(notes) ? null : notes.Trim(),
            paymentMethod,
            currency.Trim().ToUpperInvariant());

        foreach (var item in items)
        {
            order._items.Add(OrderItem.Create(
                order.Id,
                item.ProductId,
                item.ProductTitleSnapshot,
                item.SkuSnapshot,
                item.AttributesSnapshotJson,
                item.Quantity,
                item.UnitPrice,
                item.VariantId,
                item.VariantNameSnapshot));
        }

        if (order._items.Count == 0)
        {
            throw new InvalidOperationException("Order must contain at least one item.");
        }

        order.SubtotalAmount = Math.Round(order._items.Sum(i => i.LineTotal), 2, MidpointRounding.AwayFromZero);
        order.DiscountAmount = Math.Round(discountAmount, 2, MidpointRounding.AwayFromZero);
        order.CouponCode = string.IsNullOrWhiteSpace(couponCode) ? null : couponCode.Trim();
        order.ShippingMethodName = string.IsNullOrWhiteSpace(shippingMethodName) ? null : shippingMethodName.Trim();
        order.ShippingFee = Math.Round(shippingFee, 2, MidpointRounding.AwayFromZero);
        order.TotalAmount = Math.Round(
            Math.Max(0m, order.SubtotalAmount - order.DiscountAmount + order.ShippingFee),
            2,
            MidpointRounding.AwayFromZero);
        return order;
    }

    public Result TransitionStatus(OrderStatus nextStatus)
    {
        var isValid = (Status, nextStatus) switch
        {
            (OrderStatus.Pending, OrderStatus.Confirmed) => true,
            (OrderStatus.Pending, OrderStatus.Cancelled) => true,
            (OrderStatus.Confirmed, OrderStatus.Completed) => true,
            (OrderStatus.Confirmed, OrderStatus.Cancelled) => true,
            _ => false
        };

        if (!isValid)
        {
            return OrdersErrors.InvalidOrderStatusTransition;
        }

        Status = nextStatus;
        return Result.Success();
    }
}
