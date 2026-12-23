using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Application.Features.Health;

public sealed class GetAiEngineHealthQueryHandler(IAiEngineClient engineClient)
    : IQueryHandler<GetAiEngineHealthQuery, AiEngineHealthResponse>
{
    public Task<Result<AiEngineHealthResponse>> HandleAsync(
        GetAiEngineHealthQuery query,
        CancellationToken cancellationToken)
    {
        return engineClient.CheckHealthAsync(cancellationToken);
    }
}
