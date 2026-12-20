using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Ai.Infrastructure.Persistence.Repositories;

internal sealed class AiBuildSessionRepository(AiDbContext dbContext) : IAiBuildSessionRepository
{
    public async Task<AiBuildSession?> GetByIdWithDetailsAsync(
        Guid tenantId,
        Guid sessionId,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.BuildSessions
            .Include(s => s.Messages)
            .Include(s => s.Runs)
            .FirstOrDefaultAsync(s => s.TenantId == tenantId && s.Id == sessionId, cancellationToken);
    }

    public async Task<AiBuildSession?> GetByIdWithDetailsAsNoTrackingAsync(
        Guid tenantId,
        Guid sessionId,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.BuildSessions
            .AsNoTracking()
            .Include(s => s.Messages)
            .Include(s => s.Runs)
            .FirstOrDefaultAsync(s => s.TenantId == tenantId && s.Id == sessionId, cancellationToken);
    }

    public async Task<IReadOnlyList<AiSessionSummaryResponse>> GetSummariesAsNoTrackingAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.BuildSessions
            .AsNoTracking()
            .Where(s => s.TenantId == tenantId)
            .OrderByDescending(s => s.UpdatedAtUtc ?? s.CreatedAtUtc)
            .Select(s => new AiSessionSummaryResponse(
                s.Id,
                s.TenantId,
                s.Title,
                s.Status,
                s.LatestPlanJson != null && s.LatestPlanJson != string.Empty,
                s.AppliedConfigVersionId,
                s.Messages.Count,
                s.CreatedAtUtc,
                s.UpdatedAtUtc))
            .ToListAsync(cancellationToken);
    }

    public void Add(AiBuildSession session)
    {
        dbContext.BuildSessions.Add(session);
    }

    public void AddMessage(AiBuildMessage message)
    {
        dbContext.BuildMessages.Add(message);
    }

    public void AddRun(AiExecutionRun run)
    {
        dbContext.ExecutionRuns.Add(run);
    }
}
