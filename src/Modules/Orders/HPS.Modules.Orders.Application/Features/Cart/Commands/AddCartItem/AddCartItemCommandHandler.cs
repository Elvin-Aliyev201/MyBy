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
    IOrdersUnitOfWork ordersUnitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<AddCartItemCommand, CartResponse>
{
    public async Task<Result<CartResponse>> HandleAsync(
        AddCartItemCommand command,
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

        var tenantId = guardResult.Value;

        var product = await catalogCheckoutService.GetProductForCheckoutAsync(
            tenantId,
            command.ProductId,
            cancellationToken);

        if (product is null || !product.IsActive)
        {
            return OrdersErrors.ProductNotFoundOrInactive;
        }

        var utcNow = dateTimeProvider.UtcNow;
        var sessionToken = command.SessionToken.Trim();
        var cart = await cartRepository.GetActiveBySessionAsync(
            tenantId,
            sessionToken,
            utcNow,
            cancellationToken);

        var existingQuantity = cart?.Items
            .FirstOrDefault(i => i.ProductId == command.ProductId)?.Quantity ?? 0;

        var resultingQuantity = existingQuantity + command.Quantity;
        if (product.StockQuantity < resultingQuantity)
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

        var addResult = cart.AddOrUpdateItem(
            product.Id,
            product.Title,
            product.Sku,
            resultingQuantity,
            product.Price,
            product.Currency);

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
