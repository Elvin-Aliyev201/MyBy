using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.PlatformAdmin.Application.Abstractions;
using HPS.Modules.PlatformAdmin.Application.Contracts;

namespace HPS.Modules.PlatformAdmin.Application.Features.SystemOps;

internal sealed class GetPlatformSystemHealthQueryHandler(IPlatformReadService readService)
    : IQueryHandler<GetPlatformSystemHealthQuery, PlatformSystemHealthResponse>
{
    public Task<Result<PlatformSystemHealthResponse>> HandleAsync(
        GetPlatformSystemHealthQuery request,
        CancellationToken cancellationToken) =>
        readService.GetSystemHealthAsync(cancellationToken);
}

internal sealed class FlushCacheCommandHandler(IPlatformGovernanceService governanceService)
    : ICommandHandler<FlushCacheCommand, CacheFlushResponse>
{
    public Task<Result<CacheFlushResponse>> HandleAsync(
        FlushCacheCommand request,
        CancellationToken cancellationToken) =>
        governanceService.FlushCacheAsync(request.TenantId, cancellationToken);
}

internal sealed class GetPlatformAuditLogsQueryHandler(IPlatformReadService readService)
    : IQueryHandler<GetPlatformAuditLogsQuery, PagedResponse<PlatformAuditLogDto>>
{
    public Task<Result<PagedResponse<PlatformAuditLogDto>>> HandleAsync(
        GetPlatformAuditLogsQuery request,
        CancellationToken cancellationToken) =>
        readService.GetAuditLogsAsync(
            request.Action,
            request.Page,
            request.PageSize,
            cancellationToken);
}
