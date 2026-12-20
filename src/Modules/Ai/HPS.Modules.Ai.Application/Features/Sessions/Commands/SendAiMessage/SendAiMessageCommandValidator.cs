using FluentValidation;
using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Application.Features.Sessions.Commands.SendAiMessage;

public sealed class SendAiMessageCommandValidator : AbstractValidator<SendAiMessageCommand>
{
    public SendAiMessageCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.SessionId).NotEmpty();
        RuleFor(x => x.Prompt).NotEmpty().MaximumLength(8000);
        RuleFor(x => x.PreferredLocale).MaximumLength(16).When(x => x.PreferredLocale is not null);
    }
}
