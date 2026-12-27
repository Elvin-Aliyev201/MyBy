using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Configs.Queries.DiffConfigVersions;

public sealed class DiffConfigVersionsQueryValidator : AbstractValidator<DiffConfigVersionsQuery>
{
    public DiffConfigVersionsQueryValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.FromVersionId).NotEmpty();
        RuleFor(x => x.ToVersionId).NotEmpty();
    }
}
