using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.PlatformAdmin.Application.Contracts;

namespace HPS.Modules.PlatformAdmin.Application.Abstractions;

public interface IPlatformGovernanceService
{
    Task<Result> SuspendTenantAsync(
        Guid tenantId,
        string reason,
        CancellationToken cancellationToken = default);

    Task<Result> ActivateTenantAsync(
        Guid tenantId,
        string? reason,
        CancellationToken cancellationToken = default);

    Task<Result> RollbackTenantConfigAsync(
        Guid tenantId,
        Guid versionId,
        string reason,
        CancellationToken cancellationToken = default);

    Task<Result> SuspendUserAsync(
        Guid userId,
        string reason,
        CancellationToken cancellationToken = default);

    Task<Result> ActivateUserAsync(
        Guid userId,
        string? reason,
        CancellationToken cancellationToken = default);

    Task<Result> ChangeUserRoleAsync(
        Guid userId,
        string role,
        string? reason,
        CancellationToken cancellationToken = default);

    Task<Result<PlatformAiSettingsDto>> UpdateAiSettingsAsync(
        bool aiEnabled,
        int dailyQuotaPerTenant,
        string? reason,
        CancellationToken cancellationToken = default);

    Task<Result<CacheFlushResponse>> FlushCacheAsync(
        Guid? tenantId,
        CancellationToken cancellationToken = default);
}
