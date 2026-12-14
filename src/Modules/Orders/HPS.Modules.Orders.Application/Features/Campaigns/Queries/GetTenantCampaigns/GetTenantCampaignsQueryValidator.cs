using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;

namespace HPS.Modules.Orders.Application.Features.Campaigns.Queries.GetTenantCampaigns;

public sealed class GetTenantCampaignsQueryValidator : AbstractValidator<GetTenantCampaignsQuery>
{
    public GetTenantCampaignsQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();
    }
}
