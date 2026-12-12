using System.Security.Cryptography;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Errors;
using OrderEntity = HPS.Modules.Orders.Domain.Entities.Order;

namespace HPS.Modules.Orders.Application.Features.Orders.Commands.CheckoutCart;

public sealed class CheckoutCartCommandHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    ICatalogCheckoutService catalogCheckoutService,
    ICartRepository cartRepository,
    IOrderRepository orderRepository,
    IOrdersUnitOfWork ordersUnitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<CheckoutCartCommand, OrderResponse>
{
    public async Task<Result<OrderResponse>> HandleAsync(
        CheckoutCartCommand command,
        CancellationToken cancellationToken)
    {
        var guardResult = await StoreModuleGuardHelper.EnsureCheckoutEnabledAsync(
            tenantLookupService,
            storeConfigReader,
            command.StoreSlug,
            cancellationToken);

        if (guardResult.IsFailure)
        {
            return guardResult.Error;
        }

        var utcNow = dateTimeProvider.UtcNow;
        var tenantId = guardResult.Value;
        var cart = await cartRepository.GetActiveBySessionAsync(
            tenantId,
            command.SessionToken.Trim(),
            utcNow,
            cancellationToken);

        if (cart is null)
        {
            return OrdersErrors.CartNotFound;
        }

        if (cart.Items.Count == 0)
        {
            return OrdersErrors.CartEmpty;
        }

        var productIds = cart.Items
            .Select(i => i.ProductId)
            .Distinct()
            .ToArray();

        var productsById = await catalogCheckoutService.GetProductsForCheckoutAsync(
            tenantId,
            productIds,
            cancellationToken);

        var validationResult = BuildOrderItems(cart.Items, productsById);
        if (validationResult.IsFailure)
        {
            return validationResult.Error;
        }

        var (orderCurrency, quantitiesByProductId, orderItems) = validationResult.Value;

        var reserveResult = await catalogCheckoutService.ReserveStockAsync(
            tenantId,
            quantitiesByProductId,
            cancellationToken);

        if (reserveResult.IsFailure)
        {
            return reserveResult.Error;
        }

        var orderNumber = GenerateOrderNumber(utcNow);

        var order = OrderEntity.Create(
            tenantId,
            orderNumber,
            command.CustomerName,
            command.CustomerPhone,
            command.CustomerEmail,
            command.ShippingAddress,
            command.Notes,
            command.PaymentMethod,
            orderCurrency,
            orderItems);

        orderRepository.Add(order);
        cart.MarkConverted();

        try
        {
            await ordersUnitOfWork.SaveChangesAsync(cancellationToken);
        }
        catch
        {
            await catalogCheckoutService.ReleaseStockAsync(
                tenantId,
                quantitiesByProductId,
                CancellationToken.None);
            throw;
        }

        return order.ToOrderResponse();
    }

    private static Result<(
        string Currency,
        IReadOnlyDictionary<Guid, int> QuantitiesByProductId,
        IReadOnlyList<OrderItemInput> OrderItems)> BuildOrderItems(
        IReadOnlyCollection<CartItem> cartItems,
        IReadOnlyDictionary<Guid, CheckoutProductSnapshot> productsById)
    {
        string? orderCurrency = null;
        var quantitiesByProductId = new Dictionary<Guid, int>(cartItems.Count);
        var orderItems = new List<OrderItemInput>(cartItems.Count);

        foreach (var cartItem in cartItems)
        {
            if (!productsById.TryGetValue(cartItem.ProductId, out var product) || !product.IsActive)
            {
                return OrdersErrors.ProductNotFoundOrInactive;
            }

            if (product.StockQuantity < cartItem.Quantity)
            {
                return OrdersErrors.InsufficientStock;
            }

            var itemCurrency = product.Currency.Trim().ToUpperInvariant();
            if (orderCurrency is null)
            {
                orderCurrency = itemCurrency;
            }
            else if (!string.Equals(orderCurrency, itemCurrency, StringComparison.OrdinalIgnoreCase))
            {
                return OrdersErrors.CurrencyMismatch;
            }

            quantitiesByProductId[product.Id] = quantitiesByProductId.TryGetValue(product.Id, out var existingQty)
                ? existingQty + cartItem.Quantity
                : cartItem.Quantity;

            orderItems.Add(new OrderItemInput(
                product.Id,
                product.Title,
                product.Sku,
                product.AttributesSnapshotJson,
                cartItem.Quantity,
                product.Price));
        }

        return (orderCurrency!, quantitiesByProductId, orderItems);
    }

    private static string GenerateOrderNumber(DateTime utcNow)
    {
        var randomSuffix = new string(RandomNumberGenerator.GetItems(
            OrdersApplicationConstants.OrderNumberRandomAlphabet.AsSpan(),
            OrdersApplicationConstants.OrderNumberRandomLength));
        return $"{OrdersApplicationConstants.OrderNumberPrefix}-{utcNow:yyyyMMdd}-{randomSuffix}";
    }
}
