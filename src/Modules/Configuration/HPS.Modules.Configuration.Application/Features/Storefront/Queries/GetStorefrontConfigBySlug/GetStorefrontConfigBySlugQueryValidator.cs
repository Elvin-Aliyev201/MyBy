using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;

namespace HPS.Modules.Configuration.Application.Features.Storefront.Queries.GetStorefrontConfigBySlug;

public sealed class GetStorefrontConfigBySlugQueryValidator : AbstractValidator<GetStorefrontConfigBySlugQuery>
{
    public GetStorefrontConfigBySlugQueryValidator()
    {
        RuleFor(x => x.Slug)
            .NotEmpty()
            .MaximumLength(ConfigurationApplicationConstants.SlugMaxLength);
    }
}
