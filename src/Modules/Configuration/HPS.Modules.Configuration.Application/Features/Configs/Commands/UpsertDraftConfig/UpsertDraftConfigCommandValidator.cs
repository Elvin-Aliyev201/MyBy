using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.UpsertDraftConfig;

public sealed class UpsertDraftConfigCommandValidator : AbstractValidator<UpsertDraftConfigCommand>
{
    public UpsertDraftConfigCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.ConfigJson).NotEmpty();
    }
}
