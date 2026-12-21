using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.DeleteDraftConfig;

public sealed class DeleteDraftConfigCommandValidator : AbstractValidator<DeleteDraftConfigCommand>
{
    public DeleteDraftConfigCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.VersionId).NotEmpty();
    }
}
