using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Domain.Entities;
using CartEntity = HPS.Modules.Orders.Domain.Entities.Cart;
using OrderEntity = HPS.Modules.Orders.Domain.Entities.Order;

namespace HPS.Modules.Orders.Application.Features.Common;

internal static class OrdersMappingExtensions
{
    public static CartItemResponse ToCartItemResponse(this CartItem item)
    {
        return new CartItemResponse(
            item.Id,
            item.ProductId,
            item.VariantId,
            item.VariantNameSnapshot,
            item.ProductTitleSnapshot,
            item.SkuSnapshot,
            item.Quantity,
            item.UnitPriceSnapshot,
            item.Currency,
            item.UnitPriceSnapshot * item.Quantity);
    }

    public static CartResponse ToCartResponse(this CartEntity cart)
    {
        var items = cart.Items
            .Select(i => i.ToCartItemResponse())
            .ToList();

        return new CartResponse(
            cart.Id,
            cart.TenantId,
            cart.SessionToken,
            cart.Status,
            cart.ExpiresAtUtc,
            cart.Currency,
            cart.TotalAmount,
            items);
    }

    public static OrderItemResponse ToOrderItemResponse(this OrderItem item)
    {
        return new OrderItemResponse(
            item.Id,
            item.ProductId,
            item.VariantId,
            item.VariantNameSnapshot,
            item.ProductTitleSnapshot,
            item.SkuSnapshot,
            item.AttributesSnapshotJson,
            item.Quantity,
            item.UnitPrice,
            item.LineTotal);
    }

    public static OrderResponse ToOrderResponse(this OrderEntity order)
    {
        var items = order.Items
            .Select(i => i.ToOrderItemResponse())
            .ToList();

        return new OrderResponse(
            order.Id,
            order.TenantId,
            order.OrderNumber,
            order.CustomerName,
            order.CustomerPhone,
            order.CustomerEmail,
            order.ShippingAddress,
            order.Notes,
            order.Status,
            order.PaymentMethod,
            order.Currency,
            order.SubtotalAmount,
            order.DiscountAmount,
            order.CouponCode,
            order.ShippingMethodName,
            order.ShippingFee,
            order.TotalAmount,
            order.CreatedAtUtc,
            order.UpdatedAtUtc,
            items);
    }

    public static CouponResponse ToCouponResponse(this Coupon coupon)
    {
        return new CouponResponse(
            coupon.Id,
            coupon.TenantId,
            coupon.Code,
            coupon.DiscountType,
            coupon.DiscountValue,
            coupon.MinOrderAmount,
            coupon.MaxUsageCount,
            coupon.CurrentUsageCount,
            coupon.ExpiresAtUtc,
            coupon.IsActive,
            coupon.CreatedAtUtc,
            coupon.UpdatedAtUtc);
    }

    public static OrdersPagedResponse<OrderResponse> ToPagedOrderResponse(
        this IReadOnlyList<OrderEntity> items,
        int page,
        int pageSize,
        int totalCount)
    {
        var mapped = items.Select(o => o.ToOrderResponse()).ToList();
        var totalPages = totalCount == 0 ? 0 : (int)Math.Ceiling(totalCount / (double)pageSize);

        return new OrdersPagedResponse<OrderResponse>(
            mapped,
            page,
            pageSize,
            totalCount,
            totalPages);
    }

    public static StoreCustomerAuthResponse ToStoreCustomerAuthResponse(
        this StoreCustomer customer,
        string rawSessionToken)
    {
        return new StoreCustomerAuthResponse(
            customer.Id,
            customer.FullName,
            customer.Email,
            customer.Phone,
            customer.DefaultAddress,
            rawSessionToken);
    }

    public static StoreCustomerMeResponse ToStoreCustomerMeResponse(
        this StoreCustomer customer,
        IReadOnlyList<OrderEntity> orders)
    {
        var orderResponses = orders
            .Select(o => o.ToOrderResponse())
            .ToList();

        return new StoreCustomerMeResponse(
            customer.Id,
            customer.FullName,
            customer.Email,
            customer.Phone,
            customer.DefaultAddress,
            customer.CreatedAtUtc,
            orderResponses);
    }

    public static AdminCustomerSummaryResponse ToAdminCustomerSummaryResponse(
        this StoreCustomer customer,
        int ordersCount)
    {
        return new AdminCustomerSummaryResponse(
            customer.Id,
            customer.FullName,
            customer.Email,
            customer.Phone,
            customer.DefaultAddress,
            ordersCount,
            customer.CreatedAtUtc);
    }
}
