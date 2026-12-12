using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Queries.GetStorefrontCategories;

public sealed class GetStorefrontCategoriesQueryValidator : AbstractValidator<GetStorefrontCategoriesQuery>
{
    public GetStorefrontCategoriesQueryValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength);
    }
}
