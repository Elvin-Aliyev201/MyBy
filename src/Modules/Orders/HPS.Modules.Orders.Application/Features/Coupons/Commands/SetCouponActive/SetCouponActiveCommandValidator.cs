using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;

namespace HPS.Modules.Orders.Application.Features.Coupons.Commands.SetCouponActive;

public sealed class SetCouponActiveCommandValidator : AbstractValidator<SetCouponActiveCommand>
{
    public SetCouponActiveCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.CouponId)
            .NotEmpty();
    }
}
