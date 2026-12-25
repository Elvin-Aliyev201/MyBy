using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Application.Features.Common;

namespace HPS.Modules.Ai.Application.Features.Audit;

public sealed class RunStoreAuditCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IAiGovernanceGuard governanceGuard,
    IAiStoreApplier storeApplier,
    IStoreContextProvider storeContextProvider,
    IAiEngineClient engineClient)
    : ICommandHandler<RunStoreAuditCommand, RunStoreAuditResponse>
{
    public async Task<Result<RunStoreAuditResponse>> HandleAsync(
        RunStoreAuditCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await AiTenantAuthorization.EnsureStudioOrAnalyticsAsync(
            command.TenantId,
            currentUserContext,
            tenantAccessService,
            cancellationToken);

        if (authResult.IsFailure)
        {
            return Result.Failure<RunStoreAuditResponse>(authResult.Error);
        }

        var governanceResult = await governanceGuard.EnsureCanExecuteAsync(command.TenantId, cancellationToken);
        if (governanceResult.IsFailure)
        {
            return Result.Failure<RunStoreAuditResponse>(governanceResult.Error);
        }

        var currentConfigJson = await storeApplier.GetCurrentActiveConfigJsonAsync(
            command.TenantId,
            cancellationToken);

        var storeContext = await storeContextProvider.GetSnapshotAsync(
            command.TenantId,
            cancellationToken);

        var request = new AiEngineAuditStoreRequest(
            command.TenantId,
            currentConfigJson,
            storeContext,
            command.PreferredLocale);

        var auditResult = await engineClient.AuditStoreAsync(request, cancellationToken);
        if (auditResult.IsFailure)
        {
            return Result.Failure<RunStoreAuditResponse>(auditResult.Error);
        }

        var payload = auditResult.Value;
        return Result.Success(new RunStoreAuditResponse(
            payload.Score,
            payload.Summary,
            payload.Findings,
            payload.TokensUsed,
            payload.LatencyMs));
    }
}
