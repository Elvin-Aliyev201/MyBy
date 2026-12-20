using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Orders.Queries.GetOrderInvoicePdf;

public sealed class GetOrderInvoicePdfQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IOrderRepository orderRepository,
    IOrderInvoicePdfGenerator invoicePdfGenerator)
    : IQueryHandler<GetOrderInvoicePdfQuery, OrderInvoicePdfResult>
{
    public async Task<Result<OrderInvoicePdfResult>> HandleAsync(
        GetOrderInvoicePdfQuery query,
        CancellationToken cancellationToken)
    {
        var authResult = await OrdersTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            query.TenantId,
            cancellationToken,
            TenantPermissions.OrdersRead);

        if (authResult.IsFailure)
        {
            return authResult.Error;
        }

        var order = await orderRepository.GetByIdWithItemsAsNoTrackingAsync(
            query.TenantId,
            query.OrderId,
            cancellationToken);

        if (order is null)
        {
            return OrdersErrors.OrderNotFound;
        }

        var tenant = authResult.Value;
        var lineItems = order.Items
            .Select(item => new OrderInvoiceLineItem(
                item.ProductTitleSnapshot,
                item.SkuSnapshot,
                item.VariantNameSnapshot,
                item.Quantity,
                item.UnitPrice,
                item.LineTotal))
            .ToList();

        var documentData = new OrderInvoiceDocumentData(
            tenant.Name,
            tenant.Slug,
            order.OrderNumber,
            order.CreatedAtUtc,
            order.Status.ToString(),
            order.PaymentMethod.ToString(),
            order.Currency,
            order.CustomerName,
            order.CustomerPhone,
            order.CustomerEmail,
            order.ShippingAddress,
            order.Notes,
            order.SubtotalAmount,
            order.DiscountAmount,
            order.CouponCode,
            order.ShippingMethodName,
            order.ShippingFee,
            order.TotalAmount,
            lineItems);

        var bytes = invoicePdfGenerator.Generate(documentData);
        return new OrderInvoicePdfResult(bytes, $"invoice-{order.OrderNumber}.pdf");
    }
}
