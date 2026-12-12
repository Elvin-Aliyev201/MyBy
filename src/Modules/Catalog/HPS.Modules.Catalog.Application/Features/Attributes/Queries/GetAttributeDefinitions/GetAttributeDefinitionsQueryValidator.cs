using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;

namespace HPS.Modules.Catalog.Application.Features.Attributes.Queries.GetAttributeDefinitions;

public sealed class GetAttributeDefinitionsQueryValidator : AbstractValidator<GetAttributeDefinitionsQuery>
{
    public GetAttributeDefinitionsQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();
    }
}
