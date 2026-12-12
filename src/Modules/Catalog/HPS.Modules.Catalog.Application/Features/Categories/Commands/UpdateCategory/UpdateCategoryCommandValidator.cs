using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Categories.Commands.UpdateCategory;

public sealed class UpdateCategoryCommandValidator : AbstractValidator<UpdateCategoryCommand>
{
    public UpdateCategoryCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.CategoryId)
            .NotEmpty();

        RuleFor(x => x.Slug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength)
            .Matches(CatalogApplicationConstants.SlugPattern)
            .WithMessage("Slug must contain only lowercase alphanumeric characters and single hyphens.");

        RuleFor(x => x.DisplayName)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.DisplayNameMaxLength);
    }
}
