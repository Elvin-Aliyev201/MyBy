using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Application.Features.Coupons.Commands.CreateCoupon;

public sealed class CreateCouponCommandValidator : AbstractValidator<CreateCouponCommand>
{
    public CreateCouponCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.Code)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CouponCodeMaxLength);

        RuleFor(x => x.DiscountType)
            .IsInEnum();

        RuleFor(x => x.DiscountValue)
            .GreaterThan(0m)
            .PrecisionScale(18, 2, false);

        RuleFor(x => x.DiscountValue)
            .LessThanOrEqualTo(100m)
            .When(x => x.DiscountType == CouponDiscountType.Percentage);

        RuleFor(x => x.MinOrderAmount)
            .GreaterThanOrEqualTo(0m)
            .PrecisionScale(18, 2, false)
            .When(x => x.MinOrderAmount.HasValue);

        RuleFor(x => x.MaxUsageCount)
            .GreaterThan(0)
            .When(x => x.MaxUsageCount.HasValue);
    }
}
