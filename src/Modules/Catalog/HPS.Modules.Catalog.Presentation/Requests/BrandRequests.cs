namespace HPS.Modules.Catalog.Presentation.Requests;

public sealed record CreateBrandRequest(
    string Name,
    string Slug,
    string? LogoUrl = null,
    int SortOrder = 0,
    bool IsActive = true);

public sealed record UpdateBrandRequest(
    string Name,
    string Slug,
    string? LogoUrl = null,
    int SortOrder = 0,
    bool IsActive = true);
