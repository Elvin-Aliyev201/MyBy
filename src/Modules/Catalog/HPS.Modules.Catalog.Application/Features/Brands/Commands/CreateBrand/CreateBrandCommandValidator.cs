using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Brands.Commands.CreateBrand;

public sealed class CreateBrandCommandValidator : AbstractValidator<CreateBrandCommand>
{
    public CreateBrandCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.Name)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.BrandNameMaxLength);

        RuleFor(x => x.Slug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.BrandSlugMaxLength)
            .Matches(CatalogApplicationConstants.SlugPattern)
            .WithMessage("Slug must contain only lowercase alphanumeric characters and single hyphens.");

        RuleFor(x => x.LogoUrl)
            .MaximumLength(CatalogApplicationConstants.BrandLogoUrlMaxLength)
            .When(x => x.LogoUrl is not null);
    }
}
