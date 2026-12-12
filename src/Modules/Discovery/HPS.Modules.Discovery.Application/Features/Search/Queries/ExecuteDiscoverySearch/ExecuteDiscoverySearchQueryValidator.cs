using FluentValidation;
using HPS.Modules.Discovery.Application.Contracts;
using HPS.Modules.Discovery.Application.Features.Common;

namespace HPS.Modules.Discovery.Application.Features.Search.Queries.ExecuteDiscoverySearch;

public sealed class ExecuteDiscoverySearchQueryValidator : AbstractValidator<ExecuteDiscoverySearchQuery>
{
    public ExecuteDiscoverySearchQueryValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(DiscoveryApplicationConstants.StoreSlugMaxLength);

        RuleFor(x => x.CategorySlug)
            .MaximumLength(DiscoveryApplicationConstants.CategorySlugMaxLength)
            .When(x => !string.IsNullOrWhiteSpace(x.CategorySlug));

        RuleFor(x => x.Page)
            .GreaterThanOrEqualTo(1);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, DiscoveryApplicationConstants.MaxPageSize);

        RuleForEach(x => x.Filters)
            .NotNull()
            .ChildRules(filter => filter.RuleFor(f => f.FilterId).NotEmpty())
            .When(x => x.Filters is not null);
    }
}
