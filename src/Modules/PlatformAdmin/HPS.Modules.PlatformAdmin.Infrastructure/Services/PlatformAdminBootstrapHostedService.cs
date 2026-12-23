using HPS.Modules.Identity.Domain.Enums;
using HPS.Modules.Identity.Infrastructure.Persistence;
using HPS.Modules.PlatformAdmin.Domain.Entities;
using HPS.Modules.PlatformAdmin.Infrastructure.Constants;
using HPS.Modules.PlatformAdmin.Infrastructure.Options;
using HPS.Modules.PlatformAdmin.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace HPS.Modules.PlatformAdmin.Infrastructure.Services;

internal sealed class PlatformAdminBootstrapHostedService(
    IServiceScopeFactory scopeFactory,
    IOptions<PlatformAdminOptions> options,
    ILogger<PlatformAdminBootstrapHostedService> logger) : IHostedService
{
    private const string BootstrapEmailEnvVar = "PLATFORM_SUPERADMIN_EMAIL";

    public async Task StartAsync(CancellationToken cancellationToken)
    {
        try
        {
            await using var scope = scopeFactory.CreateAsyncScope();
            var identityDb = scope.ServiceProvider.GetRequiredService<IdentityDbContext>();
            var adminDb = scope.ServiceProvider.GetRequiredService<PlatformAdminDbContext>();

            await SeedDefaultSettingsAsync(adminDb, cancellationToken);
            await PromoteBootstrapAdminsAsync(identityDb, cancellationToken);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "PlatformAdmin bootstrap skipped due to startup error.");
        }
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    private async Task SeedDefaultSettingsAsync(
        PlatformAdminDbContext adminDb,
        CancellationToken cancellationToken)
    {
        var changed = false;

        var aiEnabledExists = await adminDb.Settings
            .AsNoTracking()
            .AnyAsync(x => x.Key == PlatformAdminSchemas.AiEnabledSettingKey, cancellationToken);
        if (!aiEnabledExists)
        {
            await adminDb.Settings.AddAsync(
                PlatformSetting.Create(
                    PlatformAdminSchemas.AiEnabledSettingKey,
                    PlatformAdminSchemas.DefaultAiEnabledValue,
                    "Global Memar AI availability toggle across all stores."),
                cancellationToken);
            changed = true;
        }

        var quotaExists = await adminDb.Settings
            .AsNoTracking()
            .AnyAsync(x => x.Key == PlatformAdminSchemas.AiDailyQuotaSettingKey, cancellationToken);
        if (!quotaExists)
        {
            await adminDb.Settings.AddAsync(
                PlatformSetting.Create(
                    PlatformAdminSchemas.AiDailyQuotaSettingKey,
                    PlatformAdminSchemas.DefaultAiDailyQuotaValue,
                    "Maximum Memar AI requests allowed per store per day."),
                cancellationToken);
            changed = true;
        }

        if (changed)
        {
            await adminDb.SaveChangesAsync(cancellationToken);
        }
    }

    private async Task PromoteBootstrapAdminsAsync(
        IdentityDbContext identityDb,
        CancellationToken cancellationToken)
    {
        var normalizedEmails = CollectBootstrapEmails();
        if (normalizedEmails.Count == 0)
        {
            return;
        }

        var users = await identityDb.Users
            .Where(u => normalizedEmails.Contains(u.NormalizedEmail))
            .ToListAsync(cancellationToken);

        var promotedCount = 0;
        foreach (var user in users)
        {
            if (user.PlatformRole != PlatformRole.SuperAdmin)
            {
                user.ChangePlatformRole(PlatformRole.SuperAdmin);
                promotedCount++;
            }
        }

        if (promotedCount > 0)
        {
            await identityDb.SaveChangesAsync(cancellationToken);
            logger.LogInformation("Promoted {Count} bootstrap SuperAdmin account(s).", promotedCount);
        }
    }

    private HashSet<string> CollectBootstrapEmails()
    {
        var emails = new HashSet<string>(StringComparer.Ordinal);

        foreach (var email in options.Value.BootstrapEmails)
        {
            if (!string.IsNullOrWhiteSpace(email))
            {
                emails.Add(email.Trim().ToUpperInvariant());
            }
        }

        var envValue = Environment.GetEnvironmentVariable(BootstrapEmailEnvVar);
        if (!string.IsNullOrWhiteSpace(envValue))
        {
            foreach (var part in envValue.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            {
                emails.Add(part.ToUpperInvariant());
            }
        }

        return emails;
    }
}
