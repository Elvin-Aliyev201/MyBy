using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;

namespace HPS.Modules.Catalog.Application.Features.Reviews.Queries.GetTenantReviews;

public sealed class GetTenantReviewsQueryValidator : AbstractValidator<GetTenantReviewsQuery>
{
    public GetTenantReviewsQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();
    }
}
