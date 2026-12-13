using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Application.Features.Cart.Queries.GetCart;

public sealed class GetCartQueryHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    ICartRepository cartRepository,
    IDateTimeProvider dateTimeProvider)
    : IQueryHandler<GetCartQuery, CartResponse>
{
    public async Task<Result<CartResponse>> HandleAsync(
        GetCartQuery query,
        CancellationToken cancellationToken)
    {
        var guardResult = await StoreModuleGuardHelper.EnsureCartEnabledAsync(
            tenantLookupService,
            storeConfigReader,
            query.StoreSlug,
            cancellationToken);

        if (guardResult.IsFailure)
        {
            return guardResult.Error;
        }

        var tenantId = guardResult.Value;
        var sessionToken = query.SessionToken.Trim();

        var utcNow = dateTimeProvider.UtcNow;
        var cart = await cartRepository.GetActiveBySessionAsNoTrackingAsync(
            tenantId,
            sessionToken,
            utcNow,
            cancellationToken);

        if (cart is null)
        {
            return new CartResponse(
                Guid.Empty,
                tenantId,
                sessionToken,
                CartStatus.Active,
                utcNow.AddDays(OrdersApplicationConstants.CartExpirationDays),
                null,
                0m,
                []);
        }

        return cart.ToCartResponse();
    }
}
