namespace HPS.Modules.PlatformAdmin.Presentation.Requests;

public sealed record ReasonRequest(string Reason);

public sealed record OptionalReasonRequest(string? Reason = null);

public sealed record ChangeUserRoleRequest(string Role, string? Reason = null);

public sealed record UpdateAiSettingsRequest(
    bool AiEnabled,
    int DailyQuotaPerTenant,
    string? Reason = null);

public sealed record FlushCacheRequest(Guid? TenantId = null);
