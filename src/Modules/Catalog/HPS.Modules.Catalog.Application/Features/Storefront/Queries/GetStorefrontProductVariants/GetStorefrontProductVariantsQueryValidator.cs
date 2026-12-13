using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Queries.GetStorefrontProductVariants;

public sealed class GetStorefrontProductVariantsQueryValidator : AbstractValidator<GetStorefrontProductVariantsQuery>
{
    public GetStorefrontProductVariantsQueryValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength);

        RuleFor(x => x.ProductSlug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength);
    }
}
