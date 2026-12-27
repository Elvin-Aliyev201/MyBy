using FluentValidation;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.PlatformAdmin.Application.Abstractions;
using HPS.Modules.PlatformAdmin.Application.Contracts;

namespace HPS.Modules.PlatformAdmin.Application.Features.AiGovernance;

internal sealed class GetPlatformAiOverviewQueryHandler(IPlatformReadService readService)
    : IQueryHandler<GetPlatformAiOverviewQuery, PlatformAiOverviewResponse>
{
    public Task<Result<PlatformAiOverviewResponse>> HandleAsync(
        GetPlatformAiOverviewQuery request,
        CancellationToken cancellationToken) =>
        readService.GetAiOverviewAsync(request.Days, cancellationToken);
}

internal sealed class UpdateAiSettingsCommandHandler(IPlatformGovernanceService governanceService)
    : ICommandHandler<UpdateAiSettingsCommand, PlatformAiSettingsDto>
{
    public Task<Result<PlatformAiSettingsDto>> HandleAsync(
        UpdateAiSettingsCommand request,
        CancellationToken cancellationToken) =>
        governanceService.UpdateAiSettingsAsync(
            request.AiEnabled,
            request.DailyQuotaPerTenant,
            request.Reason,
            cancellationToken);
}

internal sealed class UpdateAiSettingsCommandValidator : AbstractValidator<UpdateAiSettingsCommand>
{
    public UpdateAiSettingsCommandValidator()
    {
        RuleFor(x => x.DailyQuotaPerTenant).InclusiveBetween(1, 10000);
        RuleFor(x => x.Reason).MaximumLength(500);
    }
}
