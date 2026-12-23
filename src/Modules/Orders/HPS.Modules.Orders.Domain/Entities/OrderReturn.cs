using HPS.BuildingBlocks.Domain.Primitives;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Domain.Enums;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Domain.Entities;

public sealed record OrderReturnItemDraft(
    Guid OrderItemId,
    Guid ProductId,
    Guid? VariantId,
    string ProductTitleSnapshot,
    string SkuSnapshot,
    string? VariantNameSnapshot,
    int Quantity,
    decimal UnitPrice);

public sealed class OrderReturn : AggregateRoot, IAuditableEntity
{
    public const int ReasonMaxLength = 500;
    public const int AdminNotesMaxLength = 500;

    private readonly List<OrderReturnItem> _items = [];

    private OrderReturn()
    {
    }

    private OrderReturn(
        Guid id,
        Guid tenantId,
        Guid orderId,
        string orderNumber,
        string returnNumber,
        string reason,
        decimal refundAmount,
        string currency,
        bool restockItems)
        : base(id)
    {
        TenantId = tenantId;
        OrderId = orderId;
        OrderNumber = orderNumber;
        ReturnNumber = returnNumber;
        Status = OrderReturnStatus.Requested;
        Reason = reason;
        RefundAmount = refundAmount;
        Currency = currency;
        RestockItems = restockItems;
        StockRestored = false;
    }

    public Guid TenantId { get; private set; }
    public Guid OrderId { get; private set; }
    public string OrderNumber { get; private set; } = string.Empty;
    public string ReturnNumber { get; private set; } = string.Empty;
    public OrderReturnStatus Status { get; private set; }
    public string Reason { get; private set; } = string.Empty;
    public string? AdminNotes { get; private set; }
    public decimal RefundAmount { get; private set; }
    public string Currency { get; private set; } = string.Empty;
    public bool RestockItems { get; private set; }
    public bool StockRestored { get; private set; }
    public byte[] RowVersion { get; private set; } = [];
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }
    public DateTime? ProcessedAtUtc { get; private set; }

    public IReadOnlyCollection<OrderReturnItem> Items => _items.AsReadOnly();

    public static OrderReturn Create(
        Guid tenantId,
        Guid orderId,
        string orderNumber,
        string returnNumber,
        string reason,
        decimal refundAmount,
        string currency,
        bool restockItems,
        IEnumerable<OrderReturnItemDraft> items)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        if (orderId == Guid.Empty)
        {
            throw new ArgumentException("Order id cannot be empty.", nameof(orderId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(orderNumber);
        ArgumentException.ThrowIfNullOrWhiteSpace(returnNumber);
        ArgumentException.ThrowIfNullOrWhiteSpace(reason);
        ArgumentException.ThrowIfNullOrWhiteSpace(currency);
        ArgumentNullException.ThrowIfNull(items);
        ArgumentOutOfRangeException.ThrowIfNegative(refundAmount);

        var orderReturn = new OrderReturn(
            Guid.NewGuid(),
            tenantId,
            orderId,
            orderNumber.Trim(),
            returnNumber.Trim(),
            NormalizeBounded(reason, ReasonMaxLength),
            Math.Round(refundAmount, 2, MidpointRounding.AwayFromZero),
            currency.Trim().ToUpperInvariant(),
            restockItems);

        foreach (var item in items)
        {
            orderReturn._items.Add(OrderReturnItem.Create(
                orderReturn.Id,
                item.OrderItemId,
                item.ProductId,
                item.VariantId,
                item.ProductTitleSnapshot,
                item.SkuSnapshot,
                item.VariantNameSnapshot,
                item.Quantity,
                item.UnitPrice));
        }

        if (orderReturn._items.Count == 0)
        {
            throw new InvalidOperationException("Order return must contain at least one item.");
        }

        return orderReturn;
    }

    public Result TransitionStatus(OrderReturnStatus targetStatus, string? adminNotes, DateTime utcNow)
    {
        var isValid = (Status, targetStatus) switch
        {
            (OrderReturnStatus.Requested, OrderReturnStatus.Approved) => true,
            (OrderReturnStatus.Requested, OrderReturnStatus.Rejected) => true,
            (OrderReturnStatus.Approved, OrderReturnStatus.Refunded) => true,
            (OrderReturnStatus.Approved, OrderReturnStatus.Rejected) => true,
            _ => false
        };

        if (!isValid)
        {
            return OrdersErrors.InvalidOrderReturnStatusTransition;
        }

        Status = targetStatus;

        if (!string.IsNullOrWhiteSpace(adminNotes))
        {
            AdminNotes = NormalizeBounded(adminNotes, AdminNotesMaxLength);
        }

        if (targetStatus is OrderReturnStatus.Refunded or OrderReturnStatus.Rejected)
        {
            ProcessedAtUtc = utcNow;
        }

        return Result.Success();
    }

    public void MarkStockRestored()
    {
        StockRestored = true;
    }

    private static string NormalizeBounded(string value, int maxLength)
    {
        var trimmed = value.Trim();
        return trimmed.Length > maxLength ? trimmed[..maxLength] : trimmed;
    }
}
