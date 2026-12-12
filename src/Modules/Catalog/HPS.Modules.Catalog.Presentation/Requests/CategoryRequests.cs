namespace HPS.Modules.Catalog.Presentation.Requests;

public sealed record CreateCategoryRequest(
    Guid? ParentId,
    string Slug,
    string DisplayName,
    int SortOrder,
    bool IsActive = true);

public sealed record UpdateCategoryRequest(
    Guid? ParentId,
    string Slug,
    string DisplayName,
    int SortOrder,
    bool IsActive);
