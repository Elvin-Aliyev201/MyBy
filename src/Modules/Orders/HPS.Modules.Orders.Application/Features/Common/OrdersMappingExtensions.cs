using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Enums;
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
        int ordersCount,
        decimal totalSpent,
        DateTime? lastOrderAtUtc)
    {
        return new AdminCustomerSummaryResponse(
            customer.Id,
            customer.FullName,
            customer.Email,
            customer.Phone,
            customer.DefaultAddress,
            ordersCount,
            customer.CreatedAtUtc,
            Math.Round(totalSpent, 2, MidpointRounding.AwayFromZero),
            customer.GetTags(),
            lastOrderAtUtc);
    }

    public static AdminCustomerDetailResponse ToAdminCustomerDetailResponse(
        this StoreCustomer customer,
        IReadOnlyList<OrderEntity> orders)
    {
        var nonCancelledOrders = orders
            .Where(o => o.Status != OrderStatus.Cancelled)
            .ToList();

        var totalSpent = Math.Round(
            nonCancelledOrders.Sum(o => o.TotalAmount),
            2,
            MidpointRounding.AwayFromZero);

        var averageOrderValue = nonCancelledOrders.Count > 0
            ? Math.Round(totalSpent / nonCancelledOrders.Count, 2, MidpointRounding.AwayFromZero)
            : 0m;

        var completedOrdersCount = orders.Count(o => o.Status == OrderStatus.Completed);
        var cancelledOrdersCount = orders.Count(o => o.Status == OrderStatus.Cancelled);
        var lastOrderAtUtc = orders.Count > 0 ? orders.Max(o => o.CreatedAtUtc) : (DateTime?)null;
        var orderResponses = orders.Select(o => o.ToOrderResponse()).ToList();

        return new AdminCustomerDetailResponse(
            customer.Id,
            customer.FullName,
            customer.Email,
            customer.Phone,
            customer.DefaultAddress,
            customer.GetTags(),
            customer.AdminNotes,
            orders.Count,
            completedOrdersCount,
            cancelledOrdersCount,
            totalSpent,
            averageOrderValue,
            lastOrderAtUtc,
            customer.CreatedAtUtc,
            orderResponses);
    }

    public static AbandonedCartSummaryItem ToAbandonedCartSummaryItem(
        this CartEntity cart,
        DateTime utcNow)
    {
        var items = cart.Items
            .OrderBy(i => i.ProductTitleSnapshot)
            .ThenBy(i => i.Id)
            .Select(i => new AbandonedCartItemSummary(
                i.ProductId,
                i.ProductTitleSnapshot,
                i.SkuSnapshot,
                i.VariantNameSnapshot,
                i.Quantity,
                i.UnitPriceSnapshot,
                Math.Round(i.UnitPriceSnapshot * i.Quantity, 2, MidpointRounding.AwayFromZero)))
            .ToList();

        var itemsCount = cart.Items.Sum(i => i.Quantity);
        var totalAmount = Math.Round(cart.TotalAmount, 2, MidpointRounding.AwayFromZero);
        var status = cart.ExpiresAtUtc < utcNow ? "Expired" : "Active";

        return new AbandonedCartSummaryItem(
            cart.Id,
            status,
            itemsCount,
            totalAmount,
            cart.Currency ?? string.Empty,
            cart.CreatedAtUtc,
            cart.UpdatedAtUtc,
            cart.ExpiresAtUtc,
            items);
    }

    public static CampaignResponse ToCampaignResponse(
        this Campaign campaign,
        DateTime utcNow)
    {
        return new CampaignResponse(
            campaign.Id,
            campaign.TenantId,
            campaign.Name,
            campaign.Description,
            campaign.BadgeText,
            campaign.DiscountType,
            campaign.DiscountValue,
            campaign.MinOrderAmount,
            campaign.StartsAtUtc,
            campaign.EndsAtUtc,
            campaign.IsFlashSale,
            campaign.IsActive,
            campaign.Priority,
            campaign.AppliedOrdersCount,
            campaign.TotalDiscountGiven,
            campaign.IsLiveAt(utcNow),
            campaign.CreatedAtUtc,
            campaign.UpdatedAtUtc);
    }
}
