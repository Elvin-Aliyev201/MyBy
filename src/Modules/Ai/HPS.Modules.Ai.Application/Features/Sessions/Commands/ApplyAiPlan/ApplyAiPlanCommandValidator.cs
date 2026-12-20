using FluentValidation;
using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Application.Features.Sessions.Commands.ApplyAiPlan;

public sealed class ApplyAiPlanCommandValidator : AbstractValidator<ApplyAiPlanCommand>
{
    public ApplyAiPlanCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.SessionId).NotEmpty();
    }
}
