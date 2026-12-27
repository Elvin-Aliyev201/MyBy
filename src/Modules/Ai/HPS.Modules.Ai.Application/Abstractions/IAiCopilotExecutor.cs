using System.Text.Json;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Application.Abstractions;

public interface IAiCopilotExecutor
{
    Task<Result<ExecuteCopilotActionResponse>> ExecuteAsync(
        Guid tenantId,
        string actionType,
        JsonElement payload,
        CancellationToken cancellationToken = default);
}
