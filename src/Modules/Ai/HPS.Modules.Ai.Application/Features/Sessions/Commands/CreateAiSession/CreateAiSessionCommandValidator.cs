using FluentValidation;
using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Application.Features.Sessions.Commands.CreateAiSession;

public sealed class CreateAiSessionCommandValidator : AbstractValidator<CreateAiSessionCommand>
{
    public CreateAiSessionCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.Title).MaximumLength(200).When(x => x.Title is not null);
    }
}
