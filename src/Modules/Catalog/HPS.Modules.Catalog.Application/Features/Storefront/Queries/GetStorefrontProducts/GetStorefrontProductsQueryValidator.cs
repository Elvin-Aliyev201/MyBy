using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Queries.GetStorefrontProducts;

public sealed class GetStorefrontProductsQueryValidator : AbstractValidator<GetStorefrontProductsQuery>
{
    public GetStorefrontProductsQueryValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength);

        RuleFor(x => x.CategorySlug)
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength)
            .When(x => !string.IsNullOrWhiteSpace(x.CategorySlug));

        RuleFor(x => x.Page)
            .GreaterThanOrEqualTo(1);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, CatalogApplicationConstants.MaxPageSize);
    }
}
