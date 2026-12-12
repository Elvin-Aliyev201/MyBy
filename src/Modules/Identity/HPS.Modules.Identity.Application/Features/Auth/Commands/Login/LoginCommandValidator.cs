using FluentValidation;
using HPS.Modules.Identity.Application.Contracts;
using HPS.Modules.Identity.Application.Features.Auth.Common;

namespace HPS.Modules.Identity.Application.Features.Auth.Commands.Login;

public sealed class LoginCommandValidator : AbstractValidator<LoginCommand>
{
    public LoginCommandValidator()
    {
        RuleFor(x => x.Email).ApplyEmailRules();
        RuleFor(x => x.Password).NotEmpty();
        RuleFor(x => x.IpAddress).ApplyOptionalIpAddressRules();
    }
}
