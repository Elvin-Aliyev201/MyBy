using HPS.Modules.Configuration.Domain.Enums;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record TenantResponse(
    Guid Id,
    Guid OwnerUserId,
    string Slug,
    string Name,
    TenantStatus Status,
    Guid? ActiveConfigVersionId,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc,
    string? LogoUrl = null,
    string? FaviconUrl = null);
