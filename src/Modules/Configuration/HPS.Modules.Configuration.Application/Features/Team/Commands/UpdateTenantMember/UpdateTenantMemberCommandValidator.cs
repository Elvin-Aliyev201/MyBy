using FluentValidation;

namespace HPS.Modules.Configuration.Application.Features.Team.Commands.UpdateTenantMember;

public sealed class UpdateTenantMemberCommandValidator : AbstractValidator<UpdateTenantMemberCommand>
{
    public UpdateTenantMemberCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.MemberId).NotEmpty();
        RuleFor(x => x.Role).IsInEnum();
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.Permissions).NotNull();
        RuleForEach(x => x.Permissions).NotEmpty().When(x => x.Permissions is not null);
    }
}
