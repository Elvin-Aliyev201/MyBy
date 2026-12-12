using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Configs.Queries.GetActiveTenantConfig;

public sealed class GetActiveTenantConfigQueryValidator : AbstractValidator<GetActiveTenantConfigQuery>
{
    public GetActiveTenantConfigQueryValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
    }
}
