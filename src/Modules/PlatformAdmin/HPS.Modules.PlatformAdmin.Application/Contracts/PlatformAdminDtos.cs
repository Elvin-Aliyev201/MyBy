namespace HPS.Modules.PlatformAdmin.Application.Contracts;

public sealed record PagedResponse<T>(
    IReadOnlyList<T> Items,
    int TotalCount,
    int Page,
    int PageSize);

public sealed record CurrencyGmvDto(
    string Currency,
    decimal GrossVolume,
    int OrdersCount);

public sealed record DailyTrendPointDto(
    string Date,
    int NewUsers,
    int NewTenants,
    int OrdersCount);

public sealed record TopStoreMetricDto(
    Guid TenantId,
    string Name,
    string Slug,
    string Status,
    int ProductsCount,
    int OrdersCount,
    decimal Revenue,
    string Currency);

public sealed record PlatformOverviewResponse(
    int TotalTenants,
    int ActiveTenants,
    int SuspendedTenants,
    int PublishedTenants,
    int TotalUsers,
    int ActiveUsers,
    int SuspendedUsers,
    int SuperAdminUsers,
    int TotalProducts,
    int TotalOrders,
    IReadOnlyList<CurrencyGmvDto> GmvByCurrency,
    IReadOnlyList<DailyTrendPointDto> DailyTrend,
    IReadOnlyList<TopStoreMetricDto> TopStores);

public sealed record PlatformTenantSummaryDto(
    Guid TenantId,
    string Name,
    string Slug,
    string Status,
    bool IsPublished,
    Guid OwnerUserId,
    string OwnerEmail,
    string OwnerFullName,
    int ProductsCount,
    int OrdersCount,
    DateTime CreatedAtUtc);

public sealed record PlatformConfigVersionDto(
    Guid VersionId,
    int VersionNumber,
    string Status,
    DateTime? PublishedAtUtc,
    DateTime CreatedAtUtc);

public sealed record PlatformTenantDetailDto(
    Guid TenantId,
    string Name,
    string Slug,
    string Status,
    Guid? ActiveConfigVersionId,
    Guid OwnerUserId,
    string OwnerEmail,
    string OwnerFullName,
    int ProductsCount,
    int CategoriesCount,
    int OrdersCount,
    int AiSessionsCount,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc,
    IReadOnlyList<PlatformConfigVersionDto> ConfigVersions);

public sealed record PlatformUserSummaryDto(
    Guid UserId,
    string Email,
    string FullName,
    string Status,
    string PlatformRole,
    int OwnedTenantsCount,
    DateTime CreatedAtUtc);

public sealed record PlatformAiSettingsDto(
    bool AiEnabled,
    int DailyQuotaPerTenant,
    DateTime? UpdatedAtUtc);

public sealed record TopAiStoreDto(
    Guid TenantId,
    string Name,
    string Slug,
    int SessionsCount,
    int MessagesCount,
    int TotalTokens);

public sealed record PlatformAiOverviewResponse(
    int TotalSessions,
    int TotalMessages,
    long TotalTokensUsed,
    double AverageLatencyMs,
    int TotalExecutionRuns,
    PlatformAiSettingsDto Settings,
    IReadOnlyList<TopAiStoreDto> TopStores);

public sealed record ServiceHealthItemDto(
    string Name,
    string Status,
    long LatencyMs,
    string? Detail);

public sealed record PlatformSystemHealthResponse(
    string OverallStatus,
    string CacheProvider,
    DateTime CheckedAtUtc,
    IReadOnlyList<ServiceHealthItemDto> Services);

public sealed record CacheFlushResponse(
    int FlushedTenantsCount,
    string Scope,
    DateTime FlushedAtUtc);

public sealed record PlatformAuditLogDto(
    Guid Id,
    Guid ActorUserId,
    string ActorEmail,
    string Action,
    string TargetType,
    string? TargetId,
    string? Reason,
    string? MetadataJson,
    string? CorrelationId,
    DateTime CreatedAtUtc);
