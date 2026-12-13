using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Queries.GetStorefrontProductReviews;

public sealed class GetStorefrontProductReviewsQueryValidator : AbstractValidator<GetStorefrontProductReviewsQuery>
{
    public GetStorefrontProductReviewsQueryValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength);

        RuleFor(x => x.ProductSlug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength);
    }
}
