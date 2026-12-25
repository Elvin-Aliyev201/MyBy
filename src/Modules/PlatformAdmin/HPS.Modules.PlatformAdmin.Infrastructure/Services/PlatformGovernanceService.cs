using System.Text.Json;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Domain.Enums;
using HPS.Modules.Configuration.Infrastructure.Persistence;
using HPS.Modules.Identity.Domain.Enums;
using HPS.Modules.Identity.Infrastructure.Persistence;
using HPS.Modules.PlatformAdmin.Application.Abstractions;
using HPS.Modules.PlatformAdmin.Application.Contracts;
using HPS.Modules.PlatformAdmin.Domain.Entities;
using HPS.Modules.PlatformAdmin.Domain.Errors;
using HPS.Modules.PlatformAdmin.Infrastructure.Constants;
using HPS.Modules.PlatformAdmin.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.PlatformAdmin.Infrastructure.Services;

internal sealed class PlatformGovernanceService(
    IdentityDbContext identityDb,
    ConfigurationDbContext configurationDb,
    PlatformAdminDbContext adminDb,
    ICurrentUserContext currentUserContext,
    ICacheService cacheService,
    IDateTimeProvider dateTimeProvider) : IPlatformGovernanceService
{
    public async Task<Result> SuspendTenantAsync(
        Guid tenantId,
        string reason,
        CancellationToken cancellationToken = default)
    {
        var tenant = await configurationDb.Tenants
            .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken);

        if (tenant is null)
        {
            return PlatformAdminErrors.TenantNotFound;
        }

        tenant.Suspend();
        await configurationDb.SaveChangesAsync(cancellationToken);
        await InvalidateTenantCachesAsync(tenant.Id, tenant.NormalizedSlug, cancellationToken);

        await WriteAuditAsync(
            "TenantSuspended",
            "Tenant",
            tenant.Id.ToString(),
            reason,
            new { tenant.Slug, tenant.Name },
            cancellationToken);

        return Result.Success();
    }

    public async Task<Result> ActivateTenantAsync(
        Guid tenantId,
        string? reason,
        CancellationToken cancellationToken = default)
    {
        var tenant = await configurationDb.Tenants
            .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken);

        if (tenant is null)
        {
            return PlatformAdminErrors.TenantNotFound;
        }

        tenant.Activate();
        await configurationDb.SaveChangesAsync(cancellationToken);
        await InvalidateTenantCachesAsync(tenant.Id, tenant.NormalizedSlug, cancellationToken);

        await WriteAuditAsync(
            "TenantActivated",
            "Tenant",
            tenant.Id.ToString(),
            reason,
            new { tenant.Slug, tenant.Name },
            cancellationToken);

        return Result.Success();
    }

    public async Task<Result> RollbackTenantConfigAsync(
        Guid tenantId,
        Guid versionId,
        string reason,
        CancellationToken cancellationToken = default)
    {
        var utcNow = dateTimeProvider.UtcNow;
        string? tenantNormalizedSlug = null;
        Guid? previousVersionId = null;
        var targetVersionNumber = 0;

        var strategy = configurationDb.Database.CreateExecutionStrategy();
        var rollbackResult = await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = await configurationDb.Database.BeginTransactionAsync(cancellationToken);

            var tenant = await configurationDb.Tenants
                .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken);

            if (tenant is null)
            {
                await transaction.RollbackAsync(cancellationToken);
                return PlatformAdminErrors.TenantNotFound;
            }

            var version = await configurationDb.StoreConfigVersions
                .FirstOrDefaultAsync(v => v.Id == versionId && v.TenantId == tenantId, cancellationToken);

            if (version is null)
            {
                await transaction.RollbackAsync(cancellationToken);
                return PlatformAdminErrors.ConfigVersionNotFound;
            }

            if (version.Status == ConfigVersionStatus.Draft)
            {
                await transaction.RollbackAsync(cancellationToken);
                return PlatformAdminErrors.CannotRollbackToDraft;
            }

            var publishedVersions = await configurationDb.StoreConfigVersions
                .Where(v => v.TenantId == tenantId && v.Status == ConfigVersionStatus.Published && v.Id != version.Id)
                .ToListAsync(cancellationToken);

            foreach (var published in publishedVersions)
            {
                published.Archive();
            }

            await configurationDb.SaveChangesAsync(cancellationToken);

            if (version.Status == ConfigVersionStatus.Validated)
            {
                var publishResult = version.Publish(utcNow);
                if (publishResult.IsFailure)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return publishResult;
                }
            }
            else if (version.Status == ConfigVersionStatus.Archived)
            {
                var restoreResult = version.RestoreFromArchive(utcNow);
                if (restoreResult.IsFailure)
                {
                    await transaction.RollbackAsync(cancellationToken);
                    return restoreResult;
                }
            }

            previousVersionId = tenant.ActiveConfigVersionId;
            tenantNormalizedSlug = tenant.NormalizedSlug;
            targetVersionNumber = version.VersionNumber;

            tenant.ActivateConfigVersion(version.Id);
            await configurationDb.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return Result.Success();
        });

        if (rollbackResult.IsFailure)
        {
            return rollbackResult;
        }

        await InvalidateTenantCachesAsync(tenantId, tenantNormalizedSlug!, cancellationToken);

        await WriteAuditAsync(
            "TenantConfigRolledBack",
            "Tenant",
            tenantId.ToString(),
            reason,
            new { previousVersionId, targetVersionId = versionId, versionNumber = targetVersionNumber },
            cancellationToken);

        return Result.Success();
    }

    public async Task<Result> SuspendUserAsync(
        Guid userId,
        string reason,
        CancellationToken cancellationToken = default)
    {
        if (currentUserContext.UserId == userId)
        {
            return PlatformAdminErrors.CannotSuspendSelf;
        }

        var user = await identityDb.Users
            .Include(u => u.RefreshTokens)
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);

        if (user is null)
        {
            return PlatformAdminErrors.UserNotFound;
        }

        var utcNow = dateTimeProvider.UtcNow;
        user.Suspend();

        var revokedTokens = 0;
        foreach (var token in user.RefreshTokens)
        {
            if (token.IsActive(utcNow))
            {
                token.Revoke(utcNow, "superadmin-suspend", null);
                revokedTokens++;
            }
        }

        await identityDb.SaveChangesAsync(cancellationToken);

        await WriteAuditAsync(
            "UserSuspended",
            "User",
            user.Id.ToString(),
            reason,
            new { user.Email, revokedTokens },
            cancellationToken);

        return Result.Success();
    }

    public async Task<Result> ActivateUserAsync(
        Guid userId,
        string? reason,
        CancellationToken cancellationToken = default)
    {
        var user = await identityDb.Users
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);

        if (user is null)
        {
            return PlatformAdminErrors.UserNotFound;
        }

        user.Activate();
        await identityDb.SaveChangesAsync(cancellationToken);

        await WriteAuditAsync(
            "UserActivated",
            "User",
            user.Id.ToString(),
            reason,
            new { user.Email },
            cancellationToken);

        return Result.Success();
    }

    public async Task<Result> ChangeUserRoleAsync(
        Guid userId,
        string role,
        string? reason,
        CancellationToken cancellationToken = default)
    {
        if (!Enum.TryParse<PlatformRole>(role.Trim(), true, out var targetRole))
        {
            return PlatformAdminErrors.InvalidRole;
        }

        var user = await identityDb.Users
            .FirstOrDefaultAsync(u => u.Id == userId, cancellationToken);

        if (user is null)
        {
            return PlatformAdminErrors.UserNotFound;
        }

        if (currentUserContext.UserId == userId && targetRole != PlatformRole.SuperAdmin)
        {
            return PlatformAdminErrors.CannotDemoteSelf;
        }

        if (user.PlatformRole == PlatformRole.SuperAdmin && targetRole != PlatformRole.SuperAdmin)
        {
            var activeSuperAdmins = await identityDb.Users
                .AsNoTracking()
                .CountAsync(
                    u => u.PlatformRole == PlatformRole.SuperAdmin && u.Status == UserStatus.Active,
                    cancellationToken);

            if (activeSuperAdmins <= 1)
            {
                return PlatformAdminErrors.CannotDemoteLastSuperAdmin;
            }
        }

        var previousRole = user.PlatformRole;
        user.ChangePlatformRole(targetRole);
        await identityDb.SaveChangesAsync(cancellationToken);

        await WriteAuditAsync(
            "UserRoleChanged",
            "User",
            user.Id.ToString(),
            reason,
            new { user.Email, previousRole = previousRole.ToString(), newRole = targetRole.ToString() },
            cancellationToken);

        return Result.Success();
    }

    public async Task<Result<PlatformAiSettingsDto>> UpdateAiSettingsAsync(
        bool aiEnabled,
        int dailyQuotaPerTenant,
        string? reason,
        CancellationToken cancellationToken = default)
    {
        var actorId = currentUserContext.UserId;
        var enabledValue = aiEnabled ? "true" : "false";
        var quotaValue = dailyQuotaPerTenant.ToString();

        var existing = await adminDb.Settings
            .Where(s =>
                s.Key == PlatformAdminSchemas.AiEnabledSettingKey
                || s.Key == PlatformAdminSchemas.AiDailyQuotaSettingKey)
            .ToListAsync(cancellationToken);

        var enabledSetting = existing.FirstOrDefault(s => s.Key == PlatformAdminSchemas.AiEnabledSettingKey);
        if (enabledSetting is null)
        {
            await adminDb.Settings.AddAsync(
                PlatformSetting.Create(
                    PlatformAdminSchemas.AiEnabledSettingKey,
                    enabledValue,
                    "Global Memar AI availability toggle across all stores.",
                    actorId),
                cancellationToken);
        }
        else
        {
            enabledSetting.UpdateValue(enabledValue, actorId);
        }

        var quotaSetting = existing.FirstOrDefault(s => s.Key == PlatformAdminSchemas.AiDailyQuotaSettingKey);
        if (quotaSetting is null)
        {
            await adminDb.Settings.AddAsync(
                PlatformSetting.Create(
                    PlatformAdminSchemas.AiDailyQuotaSettingKey,
                    quotaValue,
                    "Maximum Memar AI requests allowed per store per day.",
                    actorId),
                cancellationToken);
        }
        else
        {
            quotaSetting.UpdateValue(quotaValue, actorId);
        }

        var utcNow = dateTimeProvider.UtcNow;
        await adminDb.SaveChangesAsync(cancellationToken);

        await WriteAuditAsync(
            "AiSettingsUpdated",
            "PlatformSetting",
            "ai",
            reason,
            new { aiEnabled, dailyQuotaPerTenant },
            cancellationToken);

        return Result.Success(new PlatformAiSettingsDto(aiEnabled, dailyQuotaPerTenant, utcNow));
    }

    public async Task<Result<CacheFlushResponse>> FlushCacheAsync(
        Guid? tenantId,
        CancellationToken cancellationToken = default)
    {
        var utcNow = dateTimeProvider.UtcNow;
        var flushedCount = 0;
        var scope = "all";

        if (tenantId.HasValue)
        {
            var tenant = await configurationDb.Tenants
                .AsNoTracking()
                .Where(t => t.Id == tenantId.Value)
                .Select(t => new { t.Id, t.NormalizedSlug })
                .FirstOrDefaultAsync(cancellationToken);

            if (tenant is null)
            {
                return Result.Failure<CacheFlushResponse>(PlatformAdminErrors.TenantNotFound);
            }

            await InvalidateTenantCachesAsync(tenant.Id, tenant.NormalizedSlug, cancellationToken);
            flushedCount = 1;
            scope = $"tenant:{tenant.Id}";
        }
        else
        {
            var tenants = await configurationDb.Tenants
                .AsNoTracking()
                .Select(t => new { t.Id, t.NormalizedSlug })
                .ToListAsync(cancellationToken);

            foreach (var tenant in tenants)
            {
                await InvalidateTenantCachesAsync(tenant.Id, tenant.NormalizedSlug, cancellationToken);
                flushedCount++;
            }
        }

        await WriteAuditAsync(
            "CacheFlushed",
            "Cache",
            tenantId?.ToString() ?? "all",
            null,
            new { scope, flushedCount },
            cancellationToken);

        return Result.Success(new CacheFlushResponse(flushedCount, scope, utcNow));
    }

    private async Task InvalidateTenantCachesAsync(
        Guid tenantId,
        string normalizedSlug,
        CancellationToken cancellationToken)
    {
        await cacheService.RemoveAsync(CacheKeys.StoreConfigBySlug(normalizedSlug), cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(tenantId), cancellationToken);
    }

    private async Task WriteAuditAsync(
        string action,
        string targetType,
        string? targetId,
        string? reason,
        object metadata,
        CancellationToken cancellationToken)
    {
        var actorId = currentUserContext.UserId ?? Guid.Empty;
        var actorEmail = currentUserContext.Email ?? "system";
        var metadataJson = JsonSerializer.Serialize(metadata);

        var entry = PlatformAuditLog.Create(
            actorId,
            actorEmail,
            action,
            targetType,
            targetId,
            reason,
            metadataJson,
            null,
            dateTimeProvider.UtcNow);

        await adminDb.AuditLogs.AddAsync(entry, cancellationToken);
        await adminDb.SaveChangesAsync(cancellationToken);
    }
}
