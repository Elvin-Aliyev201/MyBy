using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Campaigns.Queries.GetStorefrontActiveCampaigns;

public sealed class GetStorefrontActiveCampaignsQueryValidator : AbstractValidator<GetStorefrontActiveCampaignsQuery>
{
    public GetStorefrontActiveCampaignsQueryValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.StoreSlugMaxLength);
    }
}
