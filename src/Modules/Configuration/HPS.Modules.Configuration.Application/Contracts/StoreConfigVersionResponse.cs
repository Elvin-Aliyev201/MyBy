using HPS.Modules.Configuration.Domain.Enums;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record StoreConfigVersionResponse(
    Guid Id,
    Guid TenantId,
    int VersionNumber,
    ConfigVersionStatus Status,
    string ConfigJson,
    string? ValidationErrorsJson,
    DateTime? PublishedAtUtc,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);
