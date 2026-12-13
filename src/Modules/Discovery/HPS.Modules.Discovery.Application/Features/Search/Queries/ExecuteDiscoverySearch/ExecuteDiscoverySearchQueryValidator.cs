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

        RuleFor(x => x.SearchTerm)
            .MaximumLength(DiscoveryApplicationConstants.MaxSearchTermLength)
            .When(x => x.SearchTerm is not null);

        RuleFor(x => x.Page)
            .InclusiveBetween(1, DiscoveryApplicationConstants.MaxPage);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, DiscoveryApplicationConstants.MaxPageSize);

        RuleFor(x => x.Filters)
            .Must(filters => filters!.Count <= DiscoveryApplicationConstants.MaxFilterCount)
            .WithMessage($"At most {DiscoveryApplicationConstants.MaxFilterCount} filters are allowed per request.")
            .Must(filters => filters!
                .Where(f => f is not null && !string.IsNullOrWhiteSpace(f.FilterId))
                .Select(f => f.FilterId.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Count() == filters!.Count(f => f is not null && !string.IsNullOrWhiteSpace(f.FilterId)))
            .WithMessage("Duplicate filterId entries are not allowed.")
            .When(x => x.Filters is not null);

        RuleForEach(x => x.Filters)
            .NotNull()
            .ChildRules(filter =>
            {
                filter.RuleFor(f => f.FilterId)
                    .NotEmpty()
                    .MaximumLength(DiscoveryApplicationConstants.CategorySlugMaxLength);

                filter.RuleFor(f => f.Values)
                    .Must(values => values!.Count <= DiscoveryApplicationConstants.MaxFilterValuesCount)
                    .WithMessage($"At most {DiscoveryApplicationConstants.MaxFilterValuesCount} filter values are allowed per filter.")
                    .When(f => f.Values is not null);

                filter.RuleForEach(f => f.Values)
                    .MaximumLength(DiscoveryApplicationConstants.MaxFilterValueLength)
                    .When(f => f.Values is not null);
            })
            .When(x => x.Filters is not null);
    }
}
