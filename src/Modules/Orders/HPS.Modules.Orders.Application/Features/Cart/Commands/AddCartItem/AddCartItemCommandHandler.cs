using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;
using CartEntity = HPS.Modules.Orders.Domain.Entities.Cart;

namespace HPS.Modules.Orders.Application.Features.Cart.Commands.AddCartItem;

public sealed class AddCartItemCommandHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    ICatalogCheckoutService catalogCheckoutService,
    ICartRepository cartRepository,
    ICartSessionLock cartSessionLock,
    IOrdersUnitOfWork ordersUnitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<AddCartItemCommand, CartResponse>
{
    public async Task<Result<CartResponse>> HandleAsync(
        AddCartItemCommand command,
        CancellationToken cancellationToken)
    {
        var guardResult = await StoreModuleGuardHelper.EnsureCartContextAsync(
            tenantLookupService,
            storeConfigReader,
            command.StoreSlug,
            cancellationToken);

        if (guardResult.IsFailure)
        {
            return guardResult.Error;
        }

        var tenantId = guardResult.Value.TenantId;
        var normalizedVariantId = command.VariantId == Guid.Empty ? null : command.VariantId;

        if (normalizedVariantId.HasValue && !guardResult.Value.VariantsEnabled)
        {
            return OrdersErrors.VariantsModuleDisabled;
        }

        var product = await catalogCheckoutService.GetProductForCheckoutAsync(
            tenantId,
            command.ProductId,
            cancellationToken);

        if (product is null || !product.IsActive)
        {
            return OrdersErrors.ProductNotFoundOrInactive;
        }

        CheckoutVariantSnapshot? variant = null;
        if (normalizedVariantId.HasValue)
        {
            var variantsById = await catalogCheckoutService.GetVariantsForCheckoutAsync(
                tenantId,
                [normalizedVariantId.Value],
                cancellationToken);

            if (!variantsById.TryGetValue(normalizedVariantId.Value, out variant) ||
                !variant.IsActive ||
                variant.ProductId != product.Id)
            {
                return OrdersErrors.VariantNotFoundOrInactive;
            }
        }

        var utcNow = dateTimeProvider.UtcNow;
        var sessionToken = command.SessionToken.Trim();
        await using var sessionLease = await cartSessionLock.AcquireAsync(
            tenantId,
            sessionToken,
            cancellationToken);

        var cart = await cartRepository.GetActiveBySessionAsync(
            tenantId,
            sessionToken,
            utcNow,
            cancellationToken);

        var existingQuantity = cart?.Items
            .FirstOrDefault(i => i.ProductId == command.ProductId && i.VariantId == normalizedVariantId)?.Quantity ?? 0;

        var resultingQuantity = existingQuantity + command.Quantity;
        var availableStock = variant?.StockQuantity ?? product.StockQuantity;
        if (availableStock < resultingQuantity)
        {
            return OrdersErrors.InsufficientStock;
        }

        var expiresAtUtc = utcNow.AddDays(OrdersApplicationConstants.CartExpirationDays);
        var isNewCart = cart is null;
        cart ??= CartEntity.Create(tenantId, sessionToken, expiresAtUtc);

        if (!isNewCart)
        {
            cart.ExtendExpiration(expiresAtUtc);
        }

        var itemSku = variant?.Sku ?? product.Sku;
        var itemPrice = variant?.Price ?? product.Price;

        var addResult = cart.AddOrUpdateItem(
            product.Id,
            product.Title,
            itemSku,
            resultingQuantity,
            itemPrice,
            product.Currency,
            variant?.VariantId,
            variant?.Name);

        if (addResult.IsFailure)
        {
            return addResult.Error;
        }

        if (isNewCart)
        {
            cartRepository.Add(cart);
        }

        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        return cart.ToCartResponse();
    }
}
