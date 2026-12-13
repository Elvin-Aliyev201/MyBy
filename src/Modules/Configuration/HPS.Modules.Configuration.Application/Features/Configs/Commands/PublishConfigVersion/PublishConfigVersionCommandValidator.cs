using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.PublishConfigVersion;

public sealed class PublishConfigVersionCommandValidator : AbstractValidator<PublishConfigVersionCommand>
{
    public PublishConfigVersionCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.VersionId).NotEmpty();
    }
}
