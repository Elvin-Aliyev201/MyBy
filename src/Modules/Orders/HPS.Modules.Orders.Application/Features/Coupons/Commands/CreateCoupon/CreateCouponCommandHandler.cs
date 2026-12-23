using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Coupons.Commands.CreateCoupon;

public sealed class CreateCouponCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICouponRepository couponRepository,
    IOrdersUnitOfWork ordersUnitOfWork)
    : ICommandHandler<CreateCouponCommand, CouponResponse>
{
    public async Task<Result<CouponResponse>> HandleAsync(
        CreateCouponCommand command,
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

        var normalizedCode = Coupon.NormalizeCode(command.Code);
        var exists = await couponRepository.ExistsByCodeAsync(
            command.TenantId,
            normalizedCode,
            cancellationToken);

        if (exists)
        {
            return OrdersErrors.CouponCodeAlreadyExists;
        }

        var coupon = Coupon.Create(
            command.TenantId,
            command.Code,
            command.DiscountType,
            command.DiscountValue,
            command.MinOrderAmount,
            command.MaxUsageCount,
            command.ExpiresAtUtc,
            command.IsActive);

        couponRepository.Add(coupon);
        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        return coupon.ToCouponResponse();
    }
}
