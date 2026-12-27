using System.Diagnostics;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Infrastructure.Persistence;
using HPS.Modules.Catalog.Infrastructure.Persistence;
using HPS.Modules.Configuration.Domain.Enums;
using HPS.Modules.Configuration.Infrastructure.Persistence;
using HPS.Modules.Identity.Domain.Enums;
using HPS.Modules.Identity.Infrastructure.Persistence;
using HPS.Modules.Orders.Domain.Enums;
using HPS.Modules.Orders.Infrastructure.Persistence;
using HPS.Modules.PlatformAdmin.Application.Abstractions;
using HPS.Modules.PlatformAdmin.Application.Contracts;
using HPS.Modules.PlatformAdmin.Domain.Errors;
using HPS.Modules.PlatformAdmin.Infrastructure.Constants;
using HPS.Modules.PlatformAdmin.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.PlatformAdmin.Infrastructure.Services;

internal sealed class PlatformReadService(
    IdentityDbContext identityDb,
    ConfigurationDbContext configurationDb,
    CatalogDbContext catalogDb,
    OrdersDbContext ordersDb,
    AiDbContext aiDb,
    PlatformAdminDbContext adminDb,
    ICacheService cacheService,
    IAiEngineClient aiEngineClient,
    IDateTimeProvider dateTimeProvider) : IPlatformReadService
{
    private const int DefaultPageSize = 20;
    private const int MaxPageSize = 100;

    public async Task<Result<PlatformOverviewResponse>> GetOverviewAsync(
        int days,
        CancellationToken cancellationToken = default)
    {
        var clampedDays = Math.Clamp(days, 1, 90);
        var utcNow = dateTimeProvider.UtcNow;
        var startDateUtc = utcNow.Date.AddDays(-(clampedDays - 1));

        var tenants = await configurationDb.Tenants
            .AsNoTracking()
            .Select(t => new { t.Id, t.Name, t.Slug, t.Status, t.ActiveConfigVersionId, t.CreatedAtUtc })
            .ToListAsync(cancellationToken);

        var users = await identityDb.Users
            .AsNoTracking()
            .Select(u => new { u.Id, u.Status, u.PlatformRole, u.CreatedAtUtc })
            .ToListAsync(cancellationToken);

        var productCountsByTenant = await catalogDb.Products
            .AsNoTracking()
            .GroupBy(p => p.TenantId)
            .Select(g => new { TenantId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.TenantId, x => x.Count, cancellationToken);

        var orders = await ordersDb.Orders
            .AsNoTracking()
            .Select(o => new { o.TenantId, o.Status, o.Currency, o.TotalAmount, o.CreatedAtUtc })
            .ToListAsync(cancellationToken);

        var nonCancelledOrders = orders
            .Where(o => o.Status != OrderStatus.Cancelled)
            .ToList();

        var gmvByCurrency = nonCancelledOrders
            .GroupBy(o => string.IsNullOrWhiteSpace(o.Currency) ? "AZN" : o.Currency.ToUpperInvariant())
            .Select(g => new CurrencyGmvDto(
                g.Key,
                Math.Round(g.Sum(x => x.TotalAmount), 2),
                g.Count()))
            .OrderByDescending(x => x.GrossVolume)
            .ToList();

        var usersByDate = users
            .Where(u => u.CreatedAtUtc >= startDateUtc)
            .GroupBy(u => u.CreatedAtUtc.Date)
            .ToDictionary(g => g.Key, g => g.Count());

        var tenantsByDate = tenants
            .Where(t => t.CreatedAtUtc >= startDateUtc)
            .GroupBy(t => t.CreatedAtUtc.Date)
            .ToDictionary(g => g.Key, g => g.Count());

        var ordersByDate = orders
            .Where(o => o.CreatedAtUtc >= startDateUtc)
            .GroupBy(o => o.CreatedAtUtc.Date)
            .ToDictionary(g => g.Key, g => g.Count());

        var trend = new List<DailyTrendPointDto>(clampedDays);
        for (var i = 0; i < clampedDays; i++)
        {
            var day = startDateUtc.AddDays(i);
            trend.Add(new DailyTrendPointDto(
                day.ToString("yyyy-MM-dd"),
                usersByDate.GetValueOrDefault(day),
                tenantsByDate.GetValueOrDefault(day),
                ordersByDate.GetValueOrDefault(day)));
        }

        var ordersByTenant = nonCancelledOrders
            .GroupBy(o => o.TenantId)
            .ToDictionary(
                g => g.Key,
                g => new
                {
                    Count = g.Count(),
                    Revenue = Math.Round(g.Sum(x => x.TotalAmount), 2),
                    Currency = g.Select(x => string.IsNullOrWhiteSpace(x.Currency) ? "AZN" : x.Currency.ToUpperInvariant())
                        .FirstOrDefault() ?? "AZN"
                });

        var topStores = tenants
            .Select(t =>
            {
                var orderStats = ordersByTenant.GetValueOrDefault(t.Id);
                return new TopStoreMetricDto(
                    t.Id,
                    t.Name,
                    t.Slug,
                    t.Status.ToString(),
                    productCountsByTenant.GetValueOrDefault(t.Id),
                    orderStats?.Count ?? 0,
                    orderStats?.Revenue ?? 0m,
                    orderStats?.Currency ?? "AZN");
            })
            .OrderByDescending(x => x.Revenue)
            .ThenByDescending(x => x.OrdersCount)
            .ThenByDescending(x => x.ProductsCount)
            .Take(10)
            .ToList();

        var response = new PlatformOverviewResponse(
            tenants.Count,
            tenants.Count(t => t.Status == TenantStatus.Active),
            tenants.Count(t => t.Status == TenantStatus.Suspended),
            tenants.Count(t => t.ActiveConfigVersionId.HasValue),
            users.Count,
            users.Count(u => u.Status == UserStatus.Active),
            users.Count(u => u.Status == UserStatus.Suspended),
            users.Count(u => u.PlatformRole == PlatformRole.SuperAdmin),
            productCountsByTenant.Values.Sum(),
            orders.Count,
            gmvByCurrency,
            trend,
            topStores);

        return Result.Success(response);
    }

    public async Task<Result<PagedResponse<PlatformTenantSummaryDto>>> GetTenantsAsync(
        string? search,
        string? status,
        bool? publishedOnly,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, page);
        var safePageSize = Math.Clamp(pageSize <= 0 ? DefaultPageSize : pageSize, 1, MaxPageSize);

        var query = configurationDb.Tenants.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<TenantStatus>(status.Trim(), true, out var parsedStatus))
        {
            query = query.Where(t => t.Status == parsedStatus);
        }

        if (publishedOnly.HasValue)
        {
            query = publishedOnly.Value
                ? query.Where(t => t.ActiveConfigVersionId != null)
                : query.Where(t => t.ActiveConfigVersionId == null);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            var matchingOwnerIds = await identityDb.Users
                .AsNoTracking()
                .Where(u => u.Email.Contains(term) || u.FullName.ToLower().Contains(term))
                .Select(u => u.Id)
                .ToListAsync(cancellationToken);

            query = query.Where(t =>
                t.Name.ToLower().Contains(term)
                || t.Slug.Contains(term)
                || matchingOwnerIds.Contains(t.OwnerUserId));
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var pageTenants = await query
            .OrderByDescending(t => t.CreatedAtUtc)
            .Skip((safePage - 1) * safePageSize)
            .Take(safePageSize)
            .Select(t => new
            {
                t.Id,
                t.Name,
                t.Slug,
                t.Status,
                t.ActiveConfigVersionId,
                t.OwnerUserId,
                t.CreatedAtUtc
            })
            .ToListAsync(cancellationToken);

        var ownerIds = pageTenants.Select(t => t.OwnerUserId).Distinct().ToList();
        var tenantIds = pageTenants.Select(t => t.Id).ToList();

        var owners = await identityDb.Users
            .AsNoTracking()
            .Where(u => ownerIds.Contains(u.Id))
            .Select(u => new { u.Id, u.Email, u.FullName })
            .ToDictionaryAsync(u => u.Id, cancellationToken);

        var productCounts = await catalogDb.Products
            .AsNoTracking()
            .Where(p => tenantIds.Contains(p.TenantId))
            .GroupBy(p => p.TenantId)
            .Select(g => new { TenantId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.TenantId, x => x.Count, cancellationToken);

        var orderCounts = await ordersDb.Orders
            .AsNoTracking()
            .Where(o => tenantIds.Contains(o.TenantId))
            .GroupBy(o => o.TenantId)
            .Select(g => new { TenantId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.TenantId, x => x.Count, cancellationToken);

        var items = pageTenants
            .Select(t =>
            {
                var owner = owners.GetValueOrDefault(t.OwnerUserId);
                return new PlatformTenantSummaryDto(
                    t.Id,
                    t.Name,
                    t.Slug,
                    t.Status.ToString(),
                    t.ActiveConfigVersionId.HasValue,
                    t.OwnerUserId,
                    owner?.Email ?? string.Empty,
                    owner?.FullName ?? string.Empty,
                    productCounts.GetValueOrDefault(t.Id),
                    orderCounts.GetValueOrDefault(t.Id),
                    t.CreatedAtUtc);
            })
            .ToList();

        return Result.Success(new PagedResponse<PlatformTenantSummaryDto>(items, totalCount, safePage, safePageSize));
    }

    public async Task<Result<PlatformTenantDetailDto>> GetTenantDetailAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        var tenant = await configurationDb.Tenants
            .AsNoTracking()
            .Where(t => t.Id == tenantId)
            .Select(t => new
            {
                t.Id,
                t.Name,
                t.Slug,
                t.Status,
                t.ActiveConfigVersionId,
                t.OwnerUserId,
                t.CreatedAtUtc,
                t.UpdatedAtUtc
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (tenant is null)
        {
            return Result.Failure<PlatformTenantDetailDto>(PlatformAdminErrors.TenantNotFound);
        }

        var owner = await identityDb.Users
            .AsNoTracking()
            .Where(u => u.Id == tenant.OwnerUserId)
            .Select(u => new { u.Email, u.FullName })
            .FirstOrDefaultAsync(cancellationToken);

        var productsCount = await catalogDb.Products
            .AsNoTracking()
            .CountAsync(p => p.TenantId == tenantId, cancellationToken);

        var categoriesCount = await catalogDb.Categories
            .AsNoTracking()
            .CountAsync(c => c.TenantId == tenantId, cancellationToken);

        var ordersCount = await ordersDb.Orders
            .AsNoTracking()
            .CountAsync(o => o.TenantId == tenantId, cancellationToken);

        var aiSessionsCount = await aiDb.BuildSessions
            .AsNoTracking()
            .CountAsync(s => s.TenantId == tenantId, cancellationToken);

        var versions = await configurationDb.StoreConfigVersions
            .AsNoTracking()
            .Where(v => v.TenantId == tenantId)
            .OrderByDescending(v => v.VersionNumber)
            .Select(v => new PlatformConfigVersionDto(
                v.Id,
                v.VersionNumber,
                v.Status.ToString(),
                v.PublishedAtUtc,
                v.CreatedAtUtc))
            .ToListAsync(cancellationToken);

        return Result.Success(new PlatformTenantDetailDto(
            tenant.Id,
            tenant.Name,
            tenant.Slug,
            tenant.Status.ToString(),
            tenant.ActiveConfigVersionId,
            tenant.OwnerUserId,
            owner?.Email ?? string.Empty,
            owner?.FullName ?? string.Empty,
            productsCount,
            categoriesCount,
            ordersCount,
            aiSessionsCount,
            tenant.CreatedAtUtc,
            tenant.UpdatedAtUtc,
            versions));
    }

    public async Task<Result<PagedResponse<PlatformUserSummaryDto>>> GetUsersAsync(
        string? search,
        string? status,
        string? role,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, page);
        var safePageSize = Math.Clamp(pageSize <= 0 ? DefaultPageSize : pageSize, 1, MaxPageSize);

        var query = identityDb.Users.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(status) && Enum.TryParse<UserStatus>(status.Trim(), true, out var parsedStatus))
        {
            query = query.Where(u => u.Status == parsedStatus);
        }

        if (!string.IsNullOrWhiteSpace(role) && Enum.TryParse<PlatformRole>(role.Trim(), true, out var parsedRole))
        {
            query = query.Where(u => u.PlatformRole == parsedRole);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(u => u.Email.Contains(term) || u.FullName.ToLower().Contains(term));
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var pageUsers = await query
            .OrderByDescending(u => u.CreatedAtUtc)
            .Skip((safePage - 1) * safePageSize)
            .Take(safePageSize)
            .Select(u => new
            {
                u.Id,
                u.Email,
                u.FullName,
                u.Status,
                u.PlatformRole,
                u.CreatedAtUtc
            })
            .ToListAsync(cancellationToken);

        var userIds = pageUsers.Select(u => u.Id).ToList();
        var ownedTenantCounts = await configurationDb.Tenants
            .AsNoTracking()
            .Where(t => userIds.Contains(t.OwnerUserId))
            .GroupBy(t => t.OwnerUserId)
            .Select(g => new { OwnerUserId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.OwnerUserId, x => x.Count, cancellationToken);

        var items = pageUsers
            .Select(u => new PlatformUserSummaryDto(
                u.Id,
                u.Email,
                u.FullName,
                u.Status.ToString(),
                u.PlatformRole.ToString(),
                ownedTenantCounts.GetValueOrDefault(u.Id),
                u.CreatedAtUtc))
            .ToList();

        return Result.Success(new PagedResponse<PlatformUserSummaryDto>(items, totalCount, safePage, safePageSize));
    }

    public async Task<Result<PlatformAiOverviewResponse>> GetAiOverviewAsync(
        int days,
        CancellationToken cancellationToken = default)
    {
        var clampedDays = Math.Clamp(days, 1, 90);
        var cutoffUtc = dateTimeProvider.UtcNow.AddDays(-clampedDays);

        var sessions = await aiDb.BuildSessions
            .AsNoTracking()
            .Where(s => s.CreatedAtUtc >= cutoffUtc)
            .Select(s => new { s.Id, s.TenantId })
            .ToListAsync(cancellationToken);

        var sessionIds = sessions.Select(s => s.Id).ToList();

        var messages = sessionIds.Count == 0
            ? []
            : await aiDb.BuildMessages
                .AsNoTracking()
                .Where(m => sessionIds.Contains(m.SessionId))
                .Select(m => new { m.SessionId, m.TokensUsed, m.LatencyMs })
                .ToListAsync(cancellationToken);

        var totalExecutionRuns = await aiDb.ExecutionRuns
            .AsNoTracking()
            .CountAsync(r => r.CreatedAtUtc >= cutoffUtc, cancellationToken);

        var latencySamples = messages
            .Where(m => m.LatencyMs.HasValue && m.LatencyMs.Value > 0)
            .Select(m => m.LatencyMs!.Value)
            .ToList();

        var avgLatencyMs = latencySamples.Count > 0 ? Math.Round(latencySamples.Average(), 1) : 0d;
        var totalTokens = messages.Sum(m => (long)(m.TokensUsed ?? 0));

        var sessionTenantMap = sessions.ToDictionary(s => s.Id, s => s.TenantId);
        var statsByTenant = new Dictionary<Guid, (int Sessions, int Messages, int Tokens)>();

        foreach (var session in sessions)
        {
            var current = statsByTenant.GetValueOrDefault(session.TenantId);
            statsByTenant[session.TenantId] = (current.Sessions + 1, current.Messages, current.Tokens);
        }

        foreach (var message in messages)
        {
            if (sessionTenantMap.TryGetValue(message.SessionId, out var tenantId))
            {
                var current = statsByTenant.GetValueOrDefault(tenantId);
                statsByTenant[tenantId] = (
                    current.Sessions,
                    current.Messages + 1,
                    current.Tokens + (message.TokensUsed ?? 0));
            }
        }

        var topTenantIds = statsByTenant
            .OrderByDescending(kv => kv.Value.Tokens)
            .ThenByDescending(kv => kv.Value.Messages)
            .Take(10)
            .Select(kv => kv.Key)
            .ToList();

        var tenantLookup = await configurationDb.Tenants
            .AsNoTracking()
            .Where(t => topTenantIds.Contains(t.Id))
            .Select(t => new { t.Id, t.Name, t.Slug })
            .ToDictionaryAsync(t => t.Id, cancellationToken);

        var topStores = topTenantIds
            .Select(id =>
            {
                var stat = statsByTenant[id];
                var tenant = tenantLookup.GetValueOrDefault(id);
                return new TopAiStoreDto(
                    id,
                    tenant?.Name ?? "Unknown",
                    tenant?.Slug ?? string.Empty,
                    stat.Sessions,
                    stat.Messages,
                    stat.Tokens);
            })
            .ToList();

        var settings = await adminDb.Settings
            .AsNoTracking()
            .Where(s =>
                s.Key == PlatformAdminSchemas.AiEnabledSettingKey
                || s.Key == PlatformAdminSchemas.AiDailyQuotaSettingKey)
            .ToListAsync(cancellationToken);

        var aiEnabledSetting = settings.FirstOrDefault(s => s.Key == PlatformAdminSchemas.AiEnabledSettingKey);
        var quotaSetting = settings.FirstOrDefault(s => s.Key == PlatformAdminSchemas.AiDailyQuotaSettingKey);

        var aiEnabled = !bool.TryParse(aiEnabledSetting?.Value, out var parsedEnabled) || parsedEnabled;
        var dailyQuota = int.TryParse(quotaSetting?.Value, out var parsedQuota) ? parsedQuota : 50;
        var latestUpdated = settings
            .Select(s => s.UpdatedAtUtc ?? s.CreatedAtUtc)
            .DefaultIfEmpty()
            .Max();

        return Result.Success(new PlatformAiOverviewResponse(
            sessions.Count,
            messages.Count,
            totalTokens,
            avgLatencyMs,
            totalExecutionRuns,
            new PlatformAiSettingsDto(aiEnabled, dailyQuota, latestUpdated == default ? null : latestUpdated),
            topStores));
    }

    public async Task<Result<PlatformSystemHealthResponse>> GetSystemHealthAsync(
        CancellationToken cancellationToken = default)
    {
        var services = new List<ServiceHealthItemDto>(4);

        var sqlSw = Stopwatch.StartNew();
        try
        {
            var canConnect = await adminDb.Database.CanConnectAsync(cancellationToken);
            sqlSw.Stop();
            services.Add(new ServiceHealthItemDto(
                "SQL Server",
                canConnect ? "healthy" : "unhealthy",
                sqlSw.ElapsedMilliseconds,
                canConnect ? "Database reachable" : "Connection failed"));
        }
        catch (Exception ex)
        {
            sqlSw.Stop();
            services.Add(new ServiceHealthItemDto("SQL Server", "unhealthy", sqlSw.ElapsedMilliseconds, ex.Message));
        }

        var cacheSw = Stopwatch.StartNew();
        try
        {
            const string probeKey = "platform:health:probe";
            await cacheService.SetAsync(probeKey, "ok", TimeSpan.FromSeconds(15), cancellationToken);
            var probeVal = await cacheService.GetAsync<string>(probeKey, cancellationToken);
            cacheSw.Stop();
            var probeOk = string.Equals(probeVal, "ok", StringComparison.Ordinal);
            var isFallback = string.Equals(cacheService.ProviderName, "MemoryFallback", StringComparison.OrdinalIgnoreCase);
            var cacheStatus = probeOk && !isFallback ? "healthy" : "degraded";
            services.Add(new ServiceHealthItemDto(
                "Cache",
                cacheStatus,
                cacheSw.ElapsedMilliseconds,
                $"Provider: {cacheService.ProviderName}"));
        }
        catch (Exception ex)
        {
            cacheSw.Stop();
            services.Add(new ServiceHealthItemDto("Cache", "degraded", cacheSw.ElapsedMilliseconds, ex.Message));
        }

        var aiSw = Stopwatch.StartNew();
        var aiHealth = await aiEngineClient.CheckHealthAsync(cancellationToken);
        aiSw.Stop();
        if (aiHealth.IsSuccess)
        {
            var isHealthy = string.Equals(aiHealth.Value.Status, "ok", StringComparison.OrdinalIgnoreCase);
            services.Add(new ServiceHealthItemDto(
                "Memar AI",
                isHealthy ? "healthy" : "degraded",
                aiSw.ElapsedMilliseconds,
                $"Model: {aiHealth.Value.Model ?? "unknown"}"));
        }
        else
        {
            services.Add(new ServiceHealthItemDto(
                "Memar AI",
                "degraded",
                aiSw.ElapsedMilliseconds,
                aiHealth.Error.Description));
        }

        services.Add(new ServiceHealthItemDto("HPS.Api", "healthy", 0, "API host active"));

        var overall = services.Any(s => s.Status == "unhealthy")
            ? "unhealthy"
            : services.Any(s => s.Status == "degraded")
                ? "degraded"
                : "healthy";

        return Result.Success(new PlatformSystemHealthResponse(
            overall,
            cacheService.ProviderName,
            dateTimeProvider.UtcNow,
            services));
    }

    public async Task<Result<PagedResponse<PlatformAuditLogDto>>> GetAuditLogsAsync(
        string? action,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var safePage = Math.Max(1, page);
        var safePageSize = Math.Clamp(pageSize <= 0 ? 25 : pageSize, 1, MaxPageSize);

        var query = adminDb.AuditLogs.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(action))
        {
            var normalizedAction = action.Trim();
            query = query.Where(x => x.Action == normalizedAction);
        }

        var totalCount = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(x => x.CreatedAtUtc)
            .Skip((safePage - 1) * safePageSize)
            .Take(safePageSize)
            .Select(x => new PlatformAuditLogDto(
                x.Id,
                x.ActorUserId,
                x.ActorEmail,
                x.Action,
                x.TargetType,
                x.TargetId,
                x.Reason,
                x.MetadataJson,
                x.CorrelationId,
                x.CreatedAtUtc))
            .ToListAsync(cancellationToken);

        return Result.Success(new PagedResponse<PlatformAuditLogDto>(items, totalCount, safePage, safePageSize));
    }
}
