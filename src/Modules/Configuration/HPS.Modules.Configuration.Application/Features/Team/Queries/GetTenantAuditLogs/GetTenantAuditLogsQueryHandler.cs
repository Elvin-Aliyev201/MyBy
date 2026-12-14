using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Team.Queries.GetTenantAuditLogs;

public sealed class GetTenantAuditLogsQueryHandler(
    ITenantAccessService tenantAccessService,
    ITenantAuditLogRepository auditLogRepository,
    IUserDirectoryService userDirectoryService,
    ICurrentUserContext currentUserContext)
    : IQueryHandler<GetTenantAuditLogsQuery, PagedAuditLogsResponse>
{
    private const int MaxPage = 10_000;
    private const int MaxPageSize = 100;

    public async Task<Result<PagedAuditLogsResponse>> HandleAsync(
        GetTenantAuditLogsQuery query,
        CancellationToken cancellationToken)
    {
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return ConfigurationApplicationConstants.UnauthorizedError;
        }

        var decision = await tenantAccessService.CheckAccessAsync(
            query.TenantId,
            userId.Value,
            TenantPermissions.TeamManage,
            cancellationToken);

        if (!decision.TenantExists)
        {
            return ConfigurationErrors.TenantNotFound;
        }

        if (!decision.HasAccess)
        {
            return ConfigurationErrors.TenantAccessDenied;
        }

        var page = Math.Clamp(query.Page, 1, MaxPage);
        var pageSize = Math.Clamp(query.PageSize, 1, MaxPageSize);

        var (items, totalCount) = await auditLogRepository.GetPagedByTenantAsync(
            query.TenantId,
            page,
            pageSize,
            query.Action,
            cancellationToken);

        var actorIds = items.Select(i => i.ActorUserId).Distinct().ToArray();
        var actors = await userDirectoryService.GetByIdsAsync(actorIds, cancellationToken);

        var mapped = items.Select(item =>
        {
            actors.TryGetValue(item.ActorUserId, out var actor);
            return new TenantAuditLogResponse(
                item.Id,
                item.TenantId,
                item.ActorUserId,
                actor?.Email ?? string.Empty,
                actor?.FullName ?? string.Empty,
                item.Action,
                item.EntityType,
                item.EntityId,
                item.Summary,
                item.CreatedAtUtc);
        }).ToArray();

        var totalPages = totalCount == 0
            ? 0
            : (int)Math.Ceiling(totalCount / (double)pageSize);

        return new PagedAuditLogsResponse(mapped, totalCount, page, pageSize, totalPages);
    }
}
