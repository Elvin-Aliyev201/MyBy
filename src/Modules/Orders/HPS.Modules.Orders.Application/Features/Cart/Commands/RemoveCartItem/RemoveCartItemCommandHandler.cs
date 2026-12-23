using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Cart.Commands.RemoveCartItem;

public sealed class RemoveCartItemCommandHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    ICartRepository cartRepository,
    ICartSessionLock cartSessionLock,
    IOrdersUnitOfWork ordersUnitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<RemoveCartItemCommand, CartResponse>
{
    public async Task<Result<CartResponse>> HandleAsync(
        RemoveCartItemCommand command,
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
        var sessionToken = command.SessionToken.Trim();
        await using var sessionLease = await cartSessionLock.AcquireAsync(
            tenantId,
            sessionToken,
            cancellationToken);

        var cart = await cartRepository.GetActiveBySessionAsync(
            tenantId,
            sessionToken,
            dateTimeProvider.UtcNow,
            cancellationToken);

        if (cart is null)
        {
            return OrdersErrors.CartNotFound;
        }

        var normalizedVariantId = command.VariantId == Guid.Empty ? null : command.VariantId;
        var removeResult = cart.RemoveItem(command.ProductId, normalizedVariantId);
        if (removeResult.IsFailure)
        {
            return removeResult.Error;
        }

        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        return cart.ToCartResponse();
    }
}
