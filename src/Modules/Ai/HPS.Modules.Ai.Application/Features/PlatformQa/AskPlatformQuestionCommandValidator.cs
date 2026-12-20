using FluentValidation;
using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Application.Features.PlatformQa;

public sealed class AskPlatformQuestionCommandValidator : AbstractValidator<AskPlatformQuestionCommand>
{
    public AskPlatformQuestionCommandValidator()
    {
        RuleFor(x => x.Prompt).NotEmpty().MaximumLength(4000);
    }
}
