using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Application.Features.Common;

namespace HPS.Modules.Ai.Application.Features.Insights;

public sealed class GetStoreInsightsCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IAiGovernanceGuard governanceGuard,
    IStoreContextProvider storeContextProvider,
    IAiEngineClient engineClient)
    : ICommandHandler<GetStoreInsightsCommand, StoreInsightsResponse>
{
    public async Task<Result<StoreInsightsResponse>> HandleAsync(
        GetStoreInsightsCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await AiTenantAuthorization.EnsureStudioOrAnalyticsAsync(
            command.TenantId,
            currentUserContext,
            tenantAccessService,
            cancellationToken);

        if (authResult.IsFailure)
        {
            return Result.Failure<StoreInsightsResponse>(authResult.Error);
        }

        var governanceResult = await governanceGuard.EnsureCanExecuteAsync(command.TenantId, cancellationToken);
        if (governanceResult.IsFailure)
        {
            return Result.Failure<StoreInsightsResponse>(governanceResult.Error);
        }

        var storeContext = await storeContextProvider.GetSnapshotAsync(
            command.TenantId,
            cancellationToken);

        var insightsResult = await engineClient.GenerateInsightsAsync(
            new AiEngineInsightsRequest(storeContext, command.PreferredLocale),
            cancellationToken);

        if (insightsResult.IsFailure)
        {
            return Result.Failure<StoreInsightsResponse>(insightsResult.Error);
        }

        var payload = insightsResult.Value;
        return Result.Success(new StoreInsightsResponse(
            payload.HealthScore,
            payload.Headline,
            payload.Insights,
            payload.TokensUsed,
            payload.LatencyMs));
    }
}
