using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Coupons.Queries.GetTenantCoupons;

public sealed class GetTenantCouponsQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICouponRepository couponRepository)
    : IQueryHandler<GetTenantCouponsQuery, IReadOnlyList<CouponResponse>>
{
    public async Task<Result<IReadOnlyList<CouponResponse>>> HandleAsync(
        GetTenantCouponsQuery query,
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

        var coupons = await couponRepository.GetByTenantAsNoTrackingAsync(
            query.TenantId,
            cancellationToken);

        IReadOnlyList<CouponResponse> response = coupons
            .Select(c => c.ToCouponResponse())
            .ToList();

        return Result.Success(response);
    }
}
