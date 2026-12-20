using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Application.Abstractions;

public interface IAiStoreApplier
{
    Task<AiValidationResult> ValidateConfigJsonAsync(
        Guid tenantId,
        string configJson,
        CancellationToken cancellationToken = default);

    Task<string?> GetCurrentActiveConfigJsonAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default);

    Task<Result<AiApplyResult>> ApplyAsync(
        AiApplyRequest request,
        CancellationToken cancellationToken = default);
}
