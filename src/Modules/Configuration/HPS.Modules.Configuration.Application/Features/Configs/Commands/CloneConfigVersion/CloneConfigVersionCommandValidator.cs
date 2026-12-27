using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.CloneConfigVersion;

public sealed class CloneConfigVersionCommandValidator : AbstractValidator<CloneConfigVersionCommand>
{
    public CloneConfigVersionCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.VersionId).NotEmpty();
    }
}
