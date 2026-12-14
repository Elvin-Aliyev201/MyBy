using FluentValidation;

namespace HPS.Modules.Configuration.Application.Features.Team.Commands.RemoveTenantMember;

public sealed class RemoveTenantMemberCommandValidator : AbstractValidator<RemoveTenantMemberCommand>
{
    public RemoveTenantMemberCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.MemberId).NotEmpty();
    }
}
