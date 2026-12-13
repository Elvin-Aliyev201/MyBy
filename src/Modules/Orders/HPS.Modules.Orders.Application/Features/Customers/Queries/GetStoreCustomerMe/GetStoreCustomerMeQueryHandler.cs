using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Customers.Queries.GetStoreCustomerMe;

public sealed class GetStoreCustomerMeQueryHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    IStoreCustomerRepository storeCustomerRepository,
    IOrderRepository orderRepository)
    : IQueryHandler<GetStoreCustomerMeQuery, StoreCustomerMeResponse>
{
    public async Task<Result<StoreCustomerMeResponse>> HandleAsync(
        GetStoreCustomerMeQuery query,
        CancellationToken cancellationToken)
    {
        var guardResult = await StoreModuleGuardHelper.EnsureCustomersEnabledAsync(
            tenantLookupService,
            storeConfigReader,
            query.StoreSlug,
            cancellationToken);

        if (guardResult.IsFailure)
        {
            return guardResult.Error;
        }

        var tenantId = guardResult.Value;
        var customer = await storeCustomerRepository.GetBySessionTokenAsNoTrackingAsync(
            tenantId,
            query.SessionToken.Trim(),
            cancellationToken);

        if (customer is null)
        {
            return OrdersErrors.CustomerSessionInvalid;
        }

        var orders = await orderRepository.GetByCustomerContactAsNoTrackingAsync(
            tenantId,
            customer.Email,
            customer.Phone,
            cancellationToken);

        return customer.ToStoreCustomerMeResponse(orders);
    }
}
