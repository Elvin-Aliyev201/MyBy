using FluentValidation;
using HPS.Modules.Identity.Application.Contracts;
using HPS.Modules.Identity.Application.Features.Auth.Common;

namespace HPS.Modules.Identity.Application.Features.Auth.Commands.Register;

public sealed class RegisterCommandValidator : AbstractValidator<RegisterCommand>
{
    public RegisterCommandValidator()
    {
        RuleFor(x => x.Email).ApplyEmailRules();
        RuleFor(x => x.Password).ApplyStrongPasswordRules();

        RuleFor(x => x.FullName)
            .NotEmpty()
            .MaximumLength(AuthValidationRules.FullNameMaxLength);

        RuleFor(x => x.DefaultTenantId)
            .Must(id => id != Guid.Empty)
            .When(x => x.DefaultTenantId.HasValue)
            .WithMessage("Default tenant identifier cannot be empty.");

        RuleFor(x => x.IpAddress).ApplyOptionalIpAddressRules();
    }
}
