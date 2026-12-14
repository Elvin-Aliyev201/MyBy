using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Customers.Queries.GetTenantCustomerDetail;

public sealed class GetTenantCustomerDetailQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IStoreCustomerRepository storeCustomerRepository,
    IOrderRepository orderRepository)
    : IQueryHandler<GetTenantCustomerDetailQuery, AdminCustomerDetailResponse>
{
    public async Task<Result<AdminCustomerDetailResponse>> HandleAsync(
        GetTenantCustomerDetailQuery query,
        CancellationToken cancellationToken)
    {
        var authResult = await OrdersTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            query.TenantId,
            cancellationToken,
            TenantPermissions.OrdersRead);

        if (authResult.IsFailure)
        {
            return authResult.Error;
        }

        var customer = await storeCustomerRepository.GetByIdForTenantAsNoTrackingAsync(
            query.TenantId,
            query.CustomerId,
            cancellationToken);

        if (customer is null)
        {
            return OrdersErrors.CustomerNotFound;
        }

        var orders = await orderRepository.GetByStoreCustomerIdAsNoTrackingAsync(
            query.TenantId,
            customer.Id,
            cancellationToken);

        return customer.ToAdminCustomerDetailResponse(orders);
    }
}
