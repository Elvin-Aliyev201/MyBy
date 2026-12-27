using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Application.Features.Common;

namespace HPS.Modules.Ai.Application.Features.Copilot;

public sealed class ProposeCopilotActionsCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IAiGovernanceGuard governanceGuard,
    IStoreContextProvider storeContextProvider,
    IAiEngineClient engineClient)
    : ICommandHandler<ProposeCopilotActionsCommand, ProposeCopilotActionsResponse>
{
    public async Task<Result<ProposeCopilotActionsResponse>> HandleAsync(
        ProposeCopilotActionsCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await AiTenantAuthorization.EnsureStudioOrAnalyticsAsync(
            command.TenantId,
            currentUserContext,
            tenantAccessService,
            cancellationToken);

        if (authResult.IsFailure)
        {
            return Result.Failure<ProposeCopilotActionsResponse>(authResult.Error);
        }

        var governanceResult = await governanceGuard.EnsureCanExecuteAsync(command.TenantId, cancellationToken);
        if (governanceResult.IsFailure)
        {
            return Result.Failure<ProposeCopilotActionsResponse>(governanceResult.Error);
        }

        var storeContext = await storeContextProvider.GetSnapshotAsync(
            command.TenantId,
            cancellationToken);

        var request = new AiEngineCopilotProposeRequest(
            command.TenantId,
            storeContext?.TenantName,
            command.Prompt,
            command.PreferredLocale,
            storeContext);

        var proposeResult = await engineClient.ProposeCopilotActionsAsync(request, cancellationToken);
        if (proposeResult.IsFailure)
        {
            return Result.Failure<ProposeCopilotActionsResponse>(proposeResult.Error);
        }

        var payload = proposeResult.Value;
        return Result.Success(new ProposeCopilotActionsResponse(
            payload.Status,
            payload.Language,
            payload.AssistantReply,
            payload.Actions,
            payload.TokensUsed,
            payload.LatencyMs));
    }
}
