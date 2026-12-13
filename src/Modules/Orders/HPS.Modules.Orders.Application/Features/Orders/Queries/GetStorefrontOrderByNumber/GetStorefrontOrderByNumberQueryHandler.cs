using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Orders.Queries.GetStorefrontOrderByNumber;

public sealed class GetStorefrontOrderByNumberQueryHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    IOrderRepository orderRepository)
    : IQueryHandler<GetStorefrontOrderByNumberQuery, OrderResponse>
{
    public async Task<Result<OrderResponse>> HandleAsync(
        GetStorefrontOrderByNumberQuery query,
        CancellationToken cancellationToken)
    {
        var guardResult = await StoreModuleGuardHelper.EnsureOrdersEnabledAsync(
            tenantLookupService,
            storeConfigReader,
            query.StoreSlug,
            cancellationToken);

        if (guardResult.IsFailure)
        {
            return guardResult.Error;
        }

        var order = await orderRepository.GetByOrderNumberAsNoTrackingAsync(
            guardResult.Value,
            query.OrderNumber.Trim(),
            cancellationToken);

        if (order is null)
        {
            return OrdersErrors.OrderNotFound;
        }

        var normalizedQueryPhone = NormalizePhoneDigits(query.CustomerPhone);
        var normalizedOrderPhone = NormalizePhoneDigits(order.CustomerPhone);

        if (string.IsNullOrEmpty(normalizedQueryPhone) ||
            !string.Equals(normalizedQueryPhone, normalizedOrderPhone, StringComparison.Ordinal))
        {
            return OrdersErrors.OrderNotFound;
        }

        return order.ToOrderResponse();
    }

    private static string NormalizePhoneDigits(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone))
        {
            return string.Empty;
        }

        return new string(phone.Where(char.IsDigit).ToArray());
    }
}
