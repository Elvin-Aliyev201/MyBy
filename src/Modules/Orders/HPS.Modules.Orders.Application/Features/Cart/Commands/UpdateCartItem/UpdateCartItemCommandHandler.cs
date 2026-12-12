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
        var cart = await cartRepository.GetActiveBySessionAsync(
            tenantId,
            command.SessionToken.Trim(),
            utcNow,
            cancellationToken);

        if (cart is null)
        {
            return OrdersErrors.CartNotFound;
        }

        if (command.Quantity == 0)
        {
            var removeResult = cart.RemoveItem(command.ProductId);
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

            if (product.StockQuantity < command.Quantity)
            {
                return OrdersErrors.InsufficientStock;
            }

            var updateResult = cart.AddOrUpdateItem(
                product.Id,
                product.Title,
                product.Sku,
                command.Quantity,
                product.Price,
                product.Currency);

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
