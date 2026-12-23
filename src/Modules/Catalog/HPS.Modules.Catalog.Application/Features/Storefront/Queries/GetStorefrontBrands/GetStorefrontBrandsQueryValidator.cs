using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Queries.GetStorefrontBrands;

public sealed class GetStorefrontBrandsQueryValidator : AbstractValidator<GetStorefrontBrandsQuery>
{
    public GetStorefrontBrandsQueryValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength);
    }
}
