namespace HPS.Modules.PlatformAdmin.Infrastructure.Constants;

public static class PlatformAdminSchemas
{
    public const string Schema = "platform_admin";
    public const string MigrationsHistoryTable = "__EFMigrationsHistory";
    public const string AuditLogs = "PlatformAuditLogs";
    public const string Settings = "PlatformSettings";
    public const string AiEnabledSettingKey = "ai.enabled";
    public const string AiDailyQuotaSettingKey = "ai.daily_quota_per_tenant";
    public const string DefaultAiEnabledValue = "true";
    public const string DefaultAiDailyQuotaValue = "50";
}
