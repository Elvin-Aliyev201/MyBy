namespace HPS.Modules.Configuration.Presentation.Requests;

public sealed record UpdateTenantRequest(
    string Name,
    string? LogoUrl = null,
    string? FaviconUrl = null);
