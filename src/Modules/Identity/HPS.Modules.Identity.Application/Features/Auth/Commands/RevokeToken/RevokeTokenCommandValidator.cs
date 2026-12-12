using FluentValidation;
using HPS.Modules.Identity.Application.Contracts;
using HPS.Modules.Identity.Application.Features.Auth.Common;

namespace HPS.Modules.Identity.Application.Features.Auth.Commands.RevokeToken;

public sealed class RevokeTokenCommandValidator : AbstractValidator<RevokeTokenCommand>
{
    public RevokeTokenCommandValidator()
    {
        RuleFor(x => x.RefreshToken).NotEmpty();
        RuleFor(x => x.IpAddress).ApplyOptionalIpAddressRules();
    }
}
