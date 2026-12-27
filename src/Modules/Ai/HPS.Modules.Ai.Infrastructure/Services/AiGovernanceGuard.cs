using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Domain.Errors;
using HPS.Modules.Ai.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Ai.Infrastructure.Services;

internal sealed class AiGovernanceGuard(
    AiDbContext dbContext,
    IDateTimeProvider dateTimeProvider) : IAiGovernanceGuard
{
    private const string AiEnabledSettingKey = "ai.enabled";
    private const string AiDailyQuotaSettingKey = "ai.daily_quota_per_tenant";
    private const int DefaultDailyQuotaPerTenant = 50;

    private const string SettingsQuery =
        """
        SELECT [Key], [Value]
        FROM [platform_admin].[PlatformSettings]
        WHERE [Key] IN (N'ai.enabled', N'ai.daily_quota_per_tenant')
        """;

    public async Task<Result> EnsureCanExecuteAsync(Guid? tenantId, CancellationToken cancellationToken = default)
    {
        var settings = await dbContext.Database
            .SqlQueryRaw<PlatformSettingRow>(SettingsQuery)
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var enabledRaw = settings
            .FirstOrDefault(s => string.Equals(s.Key, AiEnabledSettingKey, StringComparison.OrdinalIgnoreCase))
            ?.Value;

        if (enabledRaw is not null && bool.TryParse(enabledRaw, out var aiEnabled) && !aiEnabled)
        {
            return AiErrors.Disabled;
        }

        var quotaRaw = settings
            .FirstOrDefault(s => string.Equals(s.Key, AiDailyQuotaSettingKey, StringComparison.OrdinalIgnoreCase))
            ?.Value;

        var dailyQuota = quotaRaw is not null && int.TryParse(quotaRaw, out var parsedQuota)
            ? parsedQuota
            : DefaultDailyQuotaPerTenant;

        if (!tenantId.HasValue || tenantId.Value == Guid.Empty)
        {
            return Result.Success();
        }

        if (dailyQuota <= 0)
        {
            return AiErrors.DailyQuotaExceeded;
        }

        var dayStartUtc = dateTimeProvider.UtcNow.Date;
        var usedToday = await dbContext.ExecutionRuns
            .AsNoTracking()
            .CountAsync(
                r => r.TenantId == tenantId.Value && r.CreatedAtUtc >= dayStartUtc,
                cancellationToken);

        return usedToday >= dailyQuota
            ? AiErrors.DailyQuotaExceeded
            : Result.Success();
    }

    private sealed class PlatformSettingRow
    {
        public string Key { get; init; } = string.Empty;
        public string Value { get; init; } = string.Empty;
    }
}
