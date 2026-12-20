using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Customers.Queries.GetTenantCustomers;

public sealed class GetTenantCustomersQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IStoreCustomerRepository storeCustomerRepository)
    : IQueryHandler<GetTenantCustomersQuery, IReadOnlyList<AdminCustomerSummaryResponse>>
{
    public async Task<Result<IReadOnlyList<AdminCustomerSummaryResponse>>> HandleAsync(
        GetTenantCustomersQuery query,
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

        var rows = await storeCustomerRepository.GetWithOrdersCountByTenantAsNoTrackingAsync(
            query.TenantId,
            cancellationToken);

        IReadOnlyList<AdminCustomerSummaryResponse> response = rows
            .Select(row => row.Customer.ToAdminCustomerSummaryResponse(
                row.OrdersCount,
                row.TotalSpent,
                row.LastOrderAtUtc))
            .ToList();

        return Result.Success(response);
    }
}
