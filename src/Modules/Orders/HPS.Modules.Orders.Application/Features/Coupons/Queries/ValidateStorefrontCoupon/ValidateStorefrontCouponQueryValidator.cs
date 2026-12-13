using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Coupons.Queries.ValidateStorefrontCoupon;

public sealed class ValidateStorefrontCouponQueryValidator : AbstractValidator<ValidateStorefrontCouponQuery>
{
    public ValidateStorefrontCouponQueryValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.StoreSlugMaxLength);

        RuleFor(x => x.Code)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CouponCodeMaxLength);

        RuleFor(x => x.Subtotal)
            .GreaterThanOrEqualTo(0m);
    }
}
