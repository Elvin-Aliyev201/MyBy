using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;

namespace HPS.Modules.Orders.Application.Features.Campaigns.Commands.SetCampaignActive;

public sealed class SetCampaignActiveCommandValidator : AbstractValidator<SetCampaignActiveCommand>
{
    public SetCampaignActiveCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.CampaignId)
            .NotEmpty();
    }
}
