using FluentValidation;

namespace HPS.Modules.Configuration.Application.Features.Team.Commands.AddTenantMember;

public sealed class AddTenantMemberCommandValidator : AbstractValidator<AddTenantMemberCommand>
{
    public AddTenantMemberCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
        RuleFor(x => x.Role).IsInEnum();
        RuleForEach(x => x.Permissions).NotEmpty().When(x => x.Permissions is not null);
    }
}
