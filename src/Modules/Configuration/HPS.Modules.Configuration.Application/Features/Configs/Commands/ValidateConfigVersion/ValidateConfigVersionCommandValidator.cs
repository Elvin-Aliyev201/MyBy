using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.ValidateConfigVersion;

public sealed class ValidateConfigVersionCommandValidator : AbstractValidator<ValidateConfigVersionCommand>
{
    public ValidateConfigVersionCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.VersionId).NotEmpty();
    }
}
