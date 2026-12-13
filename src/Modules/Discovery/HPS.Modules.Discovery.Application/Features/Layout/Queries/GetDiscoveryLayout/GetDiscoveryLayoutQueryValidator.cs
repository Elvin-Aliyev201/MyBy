using FluentValidation;
using HPS.Modules.Discovery.Application.Contracts;
using HPS.Modules.Discovery.Application.Features.Common;

namespace HPS.Modules.Discovery.Application.Features.Layout.Queries.GetDiscoveryLayout;

public sealed class GetDiscoveryLayoutQueryValidator : AbstractValidator<GetDiscoveryLayoutQuery>
{
    public GetDiscoveryLayoutQueryValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(DiscoveryApplicationConstants.StoreSlugMaxLength);

        RuleFor(x => x.CategorySlug)
            .MaximumLength(DiscoveryApplicationConstants.CategorySlugMaxLength)
            .When(x => !string.IsNullOrWhiteSpace(x.CategorySlug));
    }
}
