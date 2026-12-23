using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Cart.Commands.UpdateCartItem;

public sealed class UpdateCartItemCommandHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    ICatalogCheckoutService catalogCheckoutService,
    ICartRepository cartRepository,
    ICartSessionLock cartSessionLock,
    IOrdersUnitOfWork ordersUnitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<UpdateCartItemCommand, CartResponse>
{
    public async Task<Result<CartResponse>> HandleAsync(
        UpdateCartItemCommand command,
        CancellationToken cancellationToken)
    {
        var guardResult = await StoreModuleGuardHelper.EnsureCartEnabledAsync(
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
        var sessionToken = command.SessionToken.Trim();
        var normalizedVariantId = command.VariantId == Guid.Empty ? null : command.VariantId;
        await using var sessionLease = await cartSessionLock.AcquireAsync(
            tenantId,
            sessionToken,
            cancellationToken);

        var cart = await cartRepository.GetActiveBySessionAsync(
            tenantId,
            sessionToken,
            utcNow,
            cancellationToken);

        if (cart is null)
        {
            return OrdersErrors.CartNotFound;
        }

        if (command.Quantity == 0)
        {
            var removeResult = cart.RemoveItem(command.ProductId, normalizedVariantId);
            if (removeResult.IsFailure)
            {
                return removeResult.Error;
            }
        }
        else
        {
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

            var availableStock = variant?.StockQuantity ?? product.StockQuantity;
            if (availableStock < command.Quantity)
            {
                return OrdersErrors.InsufficientStock;
            }

            var itemSku = variant?.Sku ?? product.Sku;
            var itemPrice = variant?.Price ?? product.Price;

            var updateResult = cart.AddOrUpdateItem(
                product.Id,
                product.Title,
                itemSku,
                command.Quantity,
                itemPrice,
                product.Currency,
                variant?.VariantId,
                variant?.Name);

            if (updateResult.IsFailure)
            {
                return updateResult.Error;
            }
        }

        cart.ExtendExpiration(dateTimeProvider.UtcNow.AddDays(OrdersApplicationConstants.CartExpirationDays));

        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        return cart.ToCartResponse();
    }
}
