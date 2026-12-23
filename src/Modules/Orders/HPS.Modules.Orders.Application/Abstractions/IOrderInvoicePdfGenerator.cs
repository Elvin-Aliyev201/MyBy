namespace HPS.Modules.Orders.Application.Abstractions;

public sealed record OrderInvoiceLineItem(
    string Title,
    string Sku,
    string? VariantName,
    int Quantity,
    decimal UnitPrice,
    decimal LineTotal);

public sealed record OrderInvoiceDocumentData(
    string StoreName,
    string StoreSlug,
    string OrderNumber,
    DateTime CreatedAtUtc,
    string Status,
    string PaymentMethod,
    string Currency,
    string CustomerName,
    string CustomerPhone,
    string? CustomerEmail,
    string ShippingAddress,
    string? Notes,
    decimal SubtotalAmount,
    decimal DiscountAmount,
    string? CouponCode,
    string? ShippingMethodName,
    decimal ShippingFee,
    decimal TotalAmount,
    IReadOnlyList<OrderInvoiceLineItem> Items);

public interface IOrderInvoicePdfGenerator
{
    byte[] Generate(OrderInvoiceDocumentData data);
}
