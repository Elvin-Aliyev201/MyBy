using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.PlatformAdmin.Application.Contracts;

public sealed record GetPlatformOverviewQuery(int Days = 30) : IQuery<PlatformOverviewResponse>;

public sealed record GetPlatformTenantsQuery(
    string? Search,
    string? Status,
    bool? PublishedOnly,
    int Page = 1,
    int PageSize = 20) : IQuery<PagedResponse<PlatformTenantSummaryDto>>;

public sealed record GetPlatformTenantDetailQuery(Guid TenantId) : IQuery<PlatformTenantDetailDto>;

public sealed record GetPlatformUsersQuery(
    string? Search,
    string? Status,
    string? Role,
    int Page = 1,
    int PageSize = 20) : IQuery<PagedResponse<PlatformUserSummaryDto>>;

public sealed record GetPlatformAiOverviewQuery(int Days = 30) : IQuery<PlatformAiOverviewResponse>;

public sealed record GetPlatformSystemHealthQuery : IQuery<PlatformSystemHealthResponse>;

public sealed record GetPlatformAuditLogsQuery(
    string? Action,
    int Page = 1,
    int PageSize = 25) : IQuery<PagedResponse<PlatformAuditLogDto>>;

public sealed record SuspendTenantCommand(Guid TenantId, string Reason) : ICommand;

public sealed record ActivateTenantCommand(Guid TenantId, string? Reason) : ICommand;

public sealed record RollbackTenantConfigCommand(
    Guid TenantId,
    Guid VersionId,
    string Reason) : ICommand;

public sealed record SuspendUserCommand(Guid UserId, string Reason) : ICommand;

public sealed record ActivateUserCommand(Guid UserId, string? Reason) : ICommand;

public sealed record ChangeUserRoleCommand(
    Guid UserId,
    string Role,
    string? Reason) : ICommand;

public sealed record UpdateAiSettingsCommand(
    bool AiEnabled,
    int DailyQuotaPerTenant,
    string? Reason) : ICommand<PlatformAiSettingsDto>;

public sealed record FlushCacheCommand(Guid? TenantId) : ICommand<CacheFlushResponse>;
