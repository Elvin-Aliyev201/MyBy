using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Application.Abstractions;

public interface IAiEngineClient
{
    Task<Result<AiEngineHealthResponse>> CheckHealthAsync(
        CancellationToken cancellationToken = default);

    Task<Result<AiEnginePlanResponse>> GeneratePlanAsync(
        AiEnginePlanRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<AiEngineRepairResponse>> RepairPlanAsync(
        AiEngineRepairRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<AiEngineEnrichProductResponse>> EnrichProductAsync(
        AiEngineEnrichProductRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<AiEngineAuditStoreResponse>> AuditStoreAsync(
        AiEngineAuditStoreRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<AiEngineCopilotProposeResponse>> ProposeCopilotActionsAsync(
        AiEngineCopilotProposeRequest request,
        CancellationToken cancellationToken = default);

    Task<Result> StreamAskAsync(
        AiEngineAskStreamRequest request,
        Func<string, CancellationToken, Task> onSseLine,
        CancellationToken cancellationToken = default);

    Task<Result<AiEngineInsightsResponse>> GenerateInsightsAsync(
        AiEngineInsightsRequest request,
        CancellationToken cancellationToken = default);
}
