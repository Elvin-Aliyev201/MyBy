using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Coupons.Queries.ValidateStorefrontCoupon;

public sealed class ValidateStorefrontCouponQueryHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    ICouponRepository couponRepository,
    IDateTimeProvider dateTimeProvider)
    : IQueryHandler<ValidateStorefrontCouponQuery, ValidateCouponResponse>
{
    public async Task<Result<ValidateCouponResponse>> HandleAsync(
        ValidateStorefrontCouponQuery query,
        CancellationToken cancellationToken)
    {
        var guardResult = await StoreModuleGuardHelper.EnsureCouponsEnabledAsync(
            tenantLookupService,
            storeConfigReader,
            query.StoreSlug,
            cancellationToken);

        if (guardResult.IsFailure)
        {
            return guardResult.Error;
        }

        var normalizedCode = Coupon.NormalizeCode(query.Code);
        var coupon = await couponRepository.GetByCodeAsNoTrackingAsync(
            guardResult.Value,
            normalizedCode,
            cancellationToken);

        if (coupon is null)
        {
            return OrdersErrors.CouponNotFound;
        }

        var discountResult = coupon.CalculateDiscount(query.Subtotal, dateTimeProvider.UtcNow);
        if (discountResult.IsFailure)
        {
            return discountResult.Error;
        }

        var discountAmount = discountResult.Value;
        var finalSubtotal = Math.Max(0m, query.Subtotal - discountAmount);

        return new ValidateCouponResponse(
            coupon.Code,
            coupon.DiscountType,
            coupon.DiscountValue,
            discountAmount,
            finalSubtotal);
    }
}
