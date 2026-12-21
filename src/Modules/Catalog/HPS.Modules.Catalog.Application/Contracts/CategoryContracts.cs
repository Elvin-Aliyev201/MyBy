using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Catalog.Application.Contracts;

public sealed record CategoryResponse(
    Guid Id,
    Guid TenantId,
    Guid? ParentId,
    string Slug,
    string DisplayName,
    int SortOrder,
    bool IsActive,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);

public sealed record CreateCategoryCommand(
    Guid TenantId,
    Guid? ParentId,
    string Slug,
    string DisplayName,
    int SortOrder,
    bool IsActive = true) : ICommand<CategoryResponse>;

public sealed record UpdateCategoryCommand(
    Guid TenantId,
    Guid CategoryId,
    Guid? ParentId,
    string Slug,
    string DisplayName,
    int SortOrder,
    bool IsActive) : ICommand<CategoryResponse>;

public sealed record DeleteCategoryCommand(
    Guid TenantId,
    Guid CategoryId) : ICommand;

public sealed record GetCategoriesQuery(Guid TenantId) : IQuery<IReadOnlyList<CategoryResponse>>;

public sealed record GetStorefrontCategoriesQuery(string StoreSlug) : IQuery<IReadOnlyList<CategoryResponse>>;
