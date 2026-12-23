using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Application.Features.Campaigns.Commands.UpdateCampaign;

public sealed class UpdateCampaignCommandValidator : AbstractValidator<UpdateCampaignCommand>
{
    public UpdateCampaignCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.CampaignId)
            .NotEmpty();

        RuleFor(x => x.Name)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CampaignNameMaxLength);

        RuleFor(x => x.Description)
            .MaximumLength(OrdersApplicationConstants.CampaignDescriptionMaxLength)
            .When(x => x.Description is not null);

        RuleFor(x => x.BadgeText)
            .MaximumLength(OrdersApplicationConstants.CampaignBadgeTextMaxLength)
            .When(x => x.BadgeText is not null);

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

        RuleFor(x => x.StartsAtUtc)
            .NotEmpty();

        RuleFor(x => x.EndsAtUtc)
            .NotEmpty();
    }
}
