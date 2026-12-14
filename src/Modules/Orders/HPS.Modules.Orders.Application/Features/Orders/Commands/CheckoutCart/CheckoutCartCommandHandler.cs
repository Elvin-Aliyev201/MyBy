using System.Security.Cryptography;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Data;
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
    ICouponRepository couponRepository,
    ICampaignRepository campaignRepository,
    IStoreCustomerRepository storeCustomerRepository,
    IOrdersUnitOfWork ordersUnitOfWork,
    ISharedTransactionCoordinator sharedTransactionCoordinator,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<CheckoutCartCommand, OrderResponse>
{
    private const int MaxOrderNumberAttempts = 3;
    private const string OrderNumberIndexName = "IX_Orders_TenantId_OrderNumber";
    private const string CartIdIndexName = "IX_Orders_CartId";
    public async Task<Result<OrderResponse>> HandleAsync(
        CheckoutCartCommand command,
        CancellationToken cancellationToken)
    {
        var guardResult = await StoreModuleGuardHelper.EnsureCheckoutContextAsync(
            tenantLookupService,
            storeConfigReader,
            command.StoreSlug,
            cancellationToken);

        if (guardResult.IsFailure)
        {
            return guardResult.Error;
        }

        var utcNow = dateTimeProvider.UtcNow;
        var storeContext = guardResult.Value;
        var tenantId = storeContext.TenantId;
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

        Guid? storeCustomerId = null;
        if (!string.IsNullOrWhiteSpace(command.CustomerSessionToken))
        {
            var customer = await storeCustomerRepository.GetBySessionTokenAsNoTrackingAsync(
                tenantId,
                command.CustomerSessionToken,
                utcNow,
                cancellationToken);

            storeCustomerId = customer?.Id;
        }

        var productIds = cart.Items
            .Select(i => i.ProductId)
            .Distinct()
            .ToArray();

        var productsById = await catalogCheckoutService.GetProductsForCheckoutAsync(
            tenantId,
            productIds,
            cancellationToken);

        var variantIds = cart.Items
            .Where(i => i.VariantId.HasValue)
            .Select(i => i.VariantId!.Value)
            .Distinct()
            .ToArray();

        IReadOnlyDictionary<Guid, CheckoutVariantSnapshot> variantsById = new Dictionary<Guid, CheckoutVariantSnapshot>();
        if (variantIds.Length > 0)
        {
            if (!storeContext.VariantsEnabled)
            {
                return OrdersErrors.VariantsModuleDisabled;
            }

            variantsById = await catalogCheckoutService.GetVariantsForCheckoutAsync(tenantId, variantIds, cancellationToken);
        }

        var validationResult = BuildOrderItems(cart.Items, productsById, variantsById);
        if (validationResult.IsFailure)
        {
            return validationResult.Error;
        }

        var (orderCurrency, quantitiesByProductId, quantitiesByVariantId, orderItems) = validationResult.Value;
        var subtotal = Math.Round(orderItems.Sum(i => Math.Round(i.UnitPrice, 2, MidpointRounding.AwayFromZero) * i.Quantity), 2, MidpointRounding.AwayFromZero);

        Coupon? appliedCoupon = null;
        Campaign? appliedCampaign = null;
        var discountAmount = 0m;
        string? appliedCouponCode = null;

        if (!string.IsNullOrWhiteSpace(command.CouponCode))
        {
            if (!storeContext.CouponsEnabled)
            {
                return OrdersErrors.CouponsModuleDisabled;
            }

            var normalizedCode = Coupon.NormalizeCode(command.CouponCode);
            appliedCoupon = await couponRepository.GetByCodeAsNoTrackingAsync(
                tenantId,
                normalizedCode,
                cancellationToken);

            if (appliedCoupon is null)
            {
                return OrdersErrors.CouponNotFound;
            }

            var discountResult = appliedCoupon.CalculateDiscount(subtotal, utcNow);
            if (discountResult.IsFailure)
            {
                return discountResult.Error;
            }

            discountAmount = discountResult.Value;
            appliedCouponCode = appliedCoupon.Code;
        }
        else
        {
            var liveCampaigns = await campaignRepository.GetLiveByTenantAsNoTrackingAsync(
                tenantId,
                utcNow,
                cancellationToken);

            var bestMatch = liveCampaigns
                .Select(c => new { Campaign = c, Discount = c.CalculateDiscount(subtotal) })
                .Where(x => x.Discount > 0m)
                .OrderByDescending(x => x.Discount)
                .ThenByDescending(x => x.Campaign.Priority)
                .ThenBy(x => x.Campaign.EndsAtUtc)
                .ThenBy(x => x.Campaign.CreatedAtUtc)
                .ThenBy(x => x.Campaign.Id)
                .FirstOrDefault();

            if (bestMatch is not null)
            {
                appliedCampaign = bestMatch.Campaign;
                discountAmount = bestMatch.Discount;
                appliedCouponCode = FormatCampaignCode(appliedCampaign);
            }
        }

        string? shippingMethodName = null;
        var shippingFee = 0m;

        if (!storeContext.ShippingEnabled && !string.IsNullOrWhiteSpace(command.ShippingMethodId))
        {
            return OrdersErrors.ShippingModuleDisabled;
        }

        if (storeContext.ShippingEnabled)
        {
            if (storeContext.EnabledShippingMethods.Count == 0)
            {
                return OrdersErrors.NoShippingMethodsConfigured;
            }

            if (string.IsNullOrWhiteSpace(command.ShippingMethodId))
            {
                return OrdersErrors.InvalidShippingMethod;
            }

            var requestedMethodId = command.ShippingMethodId.Trim();
            var shippingMethod = storeContext.EnabledShippingMethods.FirstOrDefault(
                m => string.Equals(m.Id?.Trim(), requestedMethodId, StringComparison.OrdinalIgnoreCase));

            if (shippingMethod is null)
            {
                return OrdersErrors.InvalidShippingMethod;
            }

            shippingMethodName = shippingMethod.Name;
            shippingFee = shippingMethod.FreeOverAmount.HasValue && subtotal >= shippingMethod.FreeOverAmount.Value
                ? 0m
                : Math.Round(Math.Max(0m, shippingMethod.Price), 2, MidpointRounding.AwayFromZero);
        }

        for (var attempt = 1; attempt <= MaxOrderNumberAttempts; attempt++)
        {
            await using var transaction = await sharedTransactionCoordinator.BeginTransactionAsync(cancellationToken);

            var locked = await cartRepository.TryLockActiveCartAsync(tenantId, cart.Id, utcNow, cancellationToken);
            if (!locked)
            {
                await transaction.RollbackAsync(CancellationToken.None);
                return OrdersErrors.CheckoutConcurrencyConflict;
            }

            if (quantitiesByProductId.Count > 0)
            {
                var reserveResult = await catalogCheckoutService.ReserveStockAsync(
                    tenantId,
                    quantitiesByProductId,
                    cancellationToken);

                if (reserveResult.IsFailure)
                {
                    await transaction.RollbackAsync(CancellationToken.None);
                    return reserveResult.Error;
                }
            }

            if (quantitiesByVariantId.Count > 0)
            {
                var reserveVariantResult = await catalogCheckoutService.ReserveVariantStockAsync(
                    tenantId,
                    quantitiesByVariantId,
                    cancellationToken);

                if (reserveVariantResult.IsFailure)
                {
                    await transaction.RollbackAsync(CancellationToken.None);
                    return reserveVariantResult.Error;
                }
            }

            if (appliedCoupon is not null)
            {
                var couponIncremented = await couponRepository.TryIncrementUsageAtomicAsync(
                    tenantId,
                    appliedCoupon.Id,
                    utcNow,
                    cancellationToken);

                if (!couponIncremented)
                {
                    await transaction.RollbackAsync(CancellationToken.None);
                    return OrdersErrors.CouponUsageLimitReached;
                }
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
                orderItems,
                discountAmount,
                appliedCouponCode,
                shippingMethodName,
                shippingFee,
                storeCustomerId,
                cart.Id,
                appliedCampaign?.Id);

            if (appliedCampaign is not null)
            {
                var campaignRecorded = await campaignRepository.TryRecordUsageAtomicAsync(
                    tenantId,
                    appliedCampaign.Id,
                    discountAmount,
                    utcNow,
                    cancellationToken);

                if (!campaignRecorded)
                {
                    await transaction.RollbackAsync(CancellationToken.None);
                    return OrdersErrors.CampaignNoLongerActive;
                }
            }

            orderRepository.Add(order);
            cart.MarkConverted();

            var saveOutcome = await ordersUnitOfWork.SaveChangesSafeAsync(cancellationToken);
            if (saveOutcome.Status == PersistenceSaveStatus.Succeeded)
            {
                await transaction.CommitAsync(cancellationToken);
                return order.ToOrderResponse();
            }

            await transaction.RollbackAsync(CancellationToken.None);

            if (saveOutcome.Status == PersistenceSaveStatus.ConcurrencyConflict ||
                (saveOutcome.ConstraintDetail?.Contains(CartIdIndexName, StringComparison.OrdinalIgnoreCase) ?? false))
            {
                return OrdersErrors.CheckoutConcurrencyConflict;
            }

            if (saveOutcome.Status == PersistenceSaveStatus.UniqueConstraintViolation &&
                (saveOutcome.ConstraintDetail?.Contains(OrderNumberIndexName, StringComparison.OrdinalIgnoreCase) ?? false) &&
                attempt < MaxOrderNumberAttempts)
            {
                ordersUnitOfWork.ClearTracker();
                cart = await cartRepository.GetActiveBySessionAsync(
                    tenantId,
                    command.SessionToken.Trim(),
                    utcNow,
                    cancellationToken);

                if (cart is null)
                {
                    return OrdersErrors.CheckoutConcurrencyConflict;
                }

                continue;
            }

            throw new InvalidOperationException($"Checkout failed due to database constraint violation: {saveOutcome.ConstraintDetail}");
        }

        return OrdersErrors.CheckoutConcurrencyConflict;
    }

    private static Result<(
        string Currency,
        IReadOnlyDictionary<Guid, int> QuantitiesByProductId,
        IReadOnlyDictionary<Guid, int> QuantitiesByVariantId,
        IReadOnlyList<OrderItemInput> OrderItems)> BuildOrderItems(
        IReadOnlyCollection<CartItem> cartItems,
        IReadOnlyDictionary<Guid, CheckoutProductSnapshot> productsById,
        IReadOnlyDictionary<Guid, CheckoutVariantSnapshot> variantsById)
    {
        string? orderCurrency = null;
        var quantitiesByProductId = new Dictionary<Guid, int>(cartItems.Count);
        var quantitiesByVariantId = new Dictionary<Guid, int>(cartItems.Count);
        var orderItems = new List<OrderItemInput>(cartItems.Count);

        foreach (var cartItem in cartItems)
        {
            if (!productsById.TryGetValue(cartItem.ProductId, out var product) || !product.IsActive)
            {
                return OrdersErrors.ProductNotFoundOrInactive;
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

            if (cartItem.VariantId.HasValue)
            {
                if (!variantsById.TryGetValue(cartItem.VariantId.Value, out var variant) ||
                    !variant.IsActive ||
                    variant.ProductId != product.Id)
                {
                    return OrdersErrors.VariantNotFoundOrInactive;
                }

                if (variant.StockQuantity < cartItem.Quantity)
                {
                    return OrdersErrors.InsufficientStock;
                }

                quantitiesByVariantId[variant.VariantId] = quantitiesByVariantId.TryGetValue(variant.VariantId, out var existingVariantQty)
                    ? existingVariantQty + cartItem.Quantity
                    : cartItem.Quantity;

                orderItems.Add(new OrderItemInput(
                    product.Id,
                    product.Title,
                    variant.Sku,
                    product.AttributesSnapshotJson,
                    cartItem.Quantity,
                    variant.Price,
                    variant.VariantId,
                    variant.Name));
            }
            else
            {
                if (product.StockQuantity < cartItem.Quantity)
                {
                    return OrdersErrors.InsufficientStock;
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
        }

        return (orderCurrency!, quantitiesByProductId, quantitiesByVariantId, orderItems);
    }

    private static string FormatCampaignCode(Campaign campaign)
    {
        const string autoPrefix = "AUTO:";
        var label = string.IsNullOrWhiteSpace(campaign.BadgeText)
            ? campaign.Name
            : campaign.BadgeText;
        var formatted = $"{autoPrefix}{label.Trim()}";
        return formatted.Length > OrdersApplicationConstants.CouponCodeMaxLength
            ? formatted[..OrdersApplicationConstants.CouponCodeMaxLength]
            : formatted;
    }

    private static string GenerateOrderNumber(DateTime utcNow)
    {
        var randomSuffix = new string(RandomNumberGenerator.GetItems(
            OrdersApplicationConstants.OrderNumberRandomAlphabet.AsSpan(),
            OrdersApplicationConstants.OrderNumberRandomLength));
        return $"{OrdersApplicationConstants.OrderNumberPrefix}-{utcNow:yyyyMMdd}-{randomSuffix}";
    }
}
