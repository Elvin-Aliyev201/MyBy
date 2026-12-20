using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Domain.Entities;

namespace HPS.Modules.Ai.Application.Features.Common;

internal static class AiMappings
{
    public static AiMessageResponse ToResponse(this AiBuildMessage message) =>
        new(
            message.Id,
            message.SessionId,
            message.Role,
            message.Content,
            message.Status,
            message.ValidationErrorsJson,
            message.TokensUsed,
            message.LatencyMs,
            message.CreatedAtUtc);

    public static AiRunResponse ToResponse(this AiExecutionRun run) =>
        new(
            run.Id,
            run.SessionId,
            run.TenantId,
            run.Mode,
            run.Status,
            run.RepairAttempts,
            run.AppliedConfigVersionId,
            run.CreatedCategoriesCount,
            run.CreatedBrandsCount,
            run.CreatedProductsCount,
            run.CreatedAtUtc);

    public static AiSessionDetailResponse ToDetailResponse(this AiBuildSession session) =>
        new(
            session.Id,
            session.TenantId,
            session.Title,
            session.Status,
            session.LatestPlanJson,
            session.LatestCatalogBlueprintJson,
            session.LatestDiffSummaryJson,
            session.AppliedConfigVersionId,
            session.CreatedAtUtc,
            session.UpdatedAtUtc,
            session.Messages.OrderBy(m => m.CreatedAtUtc).Select(ToResponse).ToList(),
            session.Runs.OrderByDescending(r => r.CreatedAtUtc).Select(ToResponse).ToList());

    public static AiSessionSummaryResponse ToSummaryResponse(this AiBuildSession session) =>
        new(
            session.Id,
            session.TenantId,
            session.Title,
            session.Status,
            !string.IsNullOrWhiteSpace(session.LatestPlanJson),
            session.AppliedConfigVersionId,
            session.Messages.Count,
            session.CreatedAtUtc,
            session.UpdatedAtUtc);
}
