using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.OrderReturns.Queries.GetOrderReturnsByOrder;

public sealed class GetOrderReturnsByOrderQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IOrderReturnRepository orderReturnRepository)
    : IQueryHandler<GetOrderReturnsByOrderQuery, IReadOnlyList<OrderReturnResponse>>
{
    public async Task<Result<IReadOnlyList<OrderReturnResponse>>> HandleAsync(
        GetOrderReturnsByOrderQuery query,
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

        var returns = await orderReturnRepository.GetByOrderAsNoTrackingAsync(
            query.TenantId,
            query.OrderId,
            cancellationToken);

        return returns
            .Select(r => r.ToResponse())
            .ToList();
    }
}
