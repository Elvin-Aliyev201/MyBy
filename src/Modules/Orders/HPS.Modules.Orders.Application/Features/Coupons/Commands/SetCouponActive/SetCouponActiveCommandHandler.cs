using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Coupons.Commands.SetCouponActive;

public sealed class SetCouponActiveCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICouponRepository couponRepository,
    IOrdersUnitOfWork ordersUnitOfWork)
    : ICommandHandler<SetCouponActiveCommand, CouponResponse>
{
    public async Task<Result<CouponResponse>> HandleAsync(
        SetCouponActiveCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await OrdersTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            command.TenantId,
            cancellationToken,
            TenantPermissions.OrdersManage);

        if (authResult.IsFailure)
        {
            return authResult.Error;
        }

        var coupon = await couponRepository.GetByIdAsync(
            command.TenantId,
            command.CouponId,
            cancellationToken);

        if (coupon is null)
        {
            return OrdersErrors.CouponNotFound;
        }

        coupon.SetActive(command.IsActive);
        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        return coupon.ToCouponResponse();
    }
}
