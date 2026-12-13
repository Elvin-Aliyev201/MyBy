using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Configs.Queries.GetTenantConfigVersions;

public sealed class GetTenantConfigVersionsQueryValidator : AbstractValidator<GetTenantConfigVersionsQuery>
{
    public GetTenantConfigVersionsQueryValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
    }
}
