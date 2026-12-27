using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Ai.Application.Abstractions;

public interface IAiGovernanceGuard
{
    Task<Result> EnsureCanExecuteAsync(Guid? tenantId, CancellationToken cancellationToken = default);
}
