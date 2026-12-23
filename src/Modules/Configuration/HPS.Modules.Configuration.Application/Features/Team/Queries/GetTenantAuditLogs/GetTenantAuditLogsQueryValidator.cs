using FluentValidation;

namespace HPS.Modules.Configuration.Application.Features.Team.Queries.GetTenantAuditLogs;

public sealed class GetTenantAuditLogsQueryValidator : AbstractValidator<GetTenantAuditLogsQuery>
{
    public GetTenantAuditLogsQueryValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.Page).InclusiveBetween(1, 10_000);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 100);
    }
}
