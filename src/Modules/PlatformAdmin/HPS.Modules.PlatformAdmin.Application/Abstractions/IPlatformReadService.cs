using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.PlatformAdmin.Application.Contracts;

namespace HPS.Modules.PlatformAdmin.Application.Abstractions;

public interface IPlatformReadService
{
    Task<Result<PlatformOverviewResponse>> GetOverviewAsync(
        int days,
        CancellationToken cancellationToken = default);

    Task<Result<PagedResponse<PlatformTenantSummaryDto>>> GetTenantsAsync(
        string? search,
        string? status,
        bool? publishedOnly,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<Result<PlatformTenantDetailDto>> GetTenantDetailAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default);

    Task<Result<PagedResponse<PlatformUserSummaryDto>>> GetUsersAsync(
        string? search,
        string? status,
        string? role,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<Result<PlatformAiOverviewResponse>> GetAiOverviewAsync(
        int days,
        CancellationToken cancellationToken = default);

    Task<Result<PlatformSystemHealthResponse>> GetSystemHealthAsync(
        CancellationToken cancellationToken = default);

    Task<Result<PagedResponse<PlatformAuditLogDto>>> GetAuditLogsAsync(
        string? action,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);
}
