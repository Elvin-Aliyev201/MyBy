using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.OrderReturns.Queries.GetTenantOrderReturns;

public sealed class GetTenantOrderReturnsQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IOrderReturnRepository orderReturnRepository)
    : IQueryHandler<GetTenantOrderReturnsQuery, IReadOnlyList<OrderReturnResponse>>
{
    public async Task<Result<IReadOnlyList<OrderReturnResponse>>> HandleAsync(
        GetTenantOrderReturnsQuery query,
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

        var returns = await orderReturnRepository.GetByTenantAsNoTrackingAsync(
            query.TenantId,
            query.Status,
            query.OrderId,
            cancellationToken);

        return returns
            .Select(r => r.ToResponse())
            .ToList();
    }
}
