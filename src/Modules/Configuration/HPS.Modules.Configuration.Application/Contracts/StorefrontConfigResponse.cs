using HPS.Modules.Configuration.Domain.Models;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record StorefrontConfigResponse(
    Guid TenantId,
    string Slug,
    string StoreName,
    int VersionNumber,
    DateTime? PublishedAtUtc,
    StoreConfigDocument Config,
    string? LogoUrl = null,
    string? FaviconUrl = null);
