using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Domain.Entities;

namespace HPS.Modules.Ai.Application.Abstractions;

public interface IAiBuildSessionRepository
{
    Task<AiBuildSession?> GetByIdWithDetailsAsync(
        Guid tenantId,
        Guid sessionId,
        CancellationToken cancellationToken = default);

    Task<AiBuildSession?> GetByIdWithDetailsAsNoTrackingAsync(
        Guid tenantId,
        Guid sessionId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<AiSessionSummaryResponse>> GetSummariesAsNoTrackingAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default);

    void Add(AiBuildSession session);
    void AddMessage(AiBuildMessage message);
    void AddRun(AiExecutionRun run);
}
