using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Coupons.Commands.DeleteCoupon;

public sealed class DeleteCouponCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICouponRepository couponRepository,
    IOrdersUnitOfWork ordersUnitOfWork)
    : ICommandHandler<DeleteCouponCommand>
{
    public async Task<Result> HandleAsync(
        DeleteCouponCommand command,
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

        couponRepository.Remove(coupon);
        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }
}
