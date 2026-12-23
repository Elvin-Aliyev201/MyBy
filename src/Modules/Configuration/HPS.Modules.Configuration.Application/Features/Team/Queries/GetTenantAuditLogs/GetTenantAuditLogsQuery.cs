using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Team.Queries.GetTenantAuditLogs;

public sealed record GetTenantAuditLogsQuery(
    Guid TenantId,
    int Page = 1,
    int PageSize = 25,
    string? Action = null) : IQuery<PagedAuditLogsResponse>;
