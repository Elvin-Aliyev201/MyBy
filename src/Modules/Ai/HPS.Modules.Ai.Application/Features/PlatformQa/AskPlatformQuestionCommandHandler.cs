using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Application.Features.PlatformQa;

public sealed class AskPlatformQuestionCommandHandler(
    IAiEngineClient engineClient,
    IAiGovernanceGuard governanceGuard,
    IStoreContextProvider storeContextProvider)
    : ICommandHandler<AskPlatformQuestionCommand, AiAskPlatformResponse>
{
    private const string QaMode = "qa";

    public async Task<Result<AiAskPlatformResponse>> HandleAsync(
        AskPlatformQuestionCommand command,
        CancellationToken cancellationToken)
    {
        var governanceResult = await governanceGuard.EnsureCanExecuteAsync(command.TenantId, cancellationToken);
        if (governanceResult.IsFailure)
        {
            return Result.Failure<AiAskPlatformResponse>(governanceResult.Error);
        }

        StoreContextSnapshot? storeContext = null;
        if (command.TenantId.HasValue && command.TenantId.Value != Guid.Empty)
        {
            storeContext = await storeContextProvider.GetSnapshotAsync(command.TenantId.Value, cancellationToken);
        }

        var request = new AiEnginePlanRequest(
            command.TenantId ?? Guid.Empty,
            Guid.Empty,
            command.Prompt.Trim(),
            QaMode,
            null,
            command.PreferredLocale,
            [],
            storeContext);

        var planResult = await engineClient.GeneratePlanAsync(request, cancellationToken);
        if (planResult.IsFailure)
        {
            return Result.Failure<AiAskPlatformResponse>(planResult.Error);
        }

        var plan = planResult.Value;
        return Result.Success(new AiAskPlatformResponse(
            plan.Status,
            plan.AssistantMessage,
            plan.TokensUsed,
            plan.LatencyMs));
    }
}
