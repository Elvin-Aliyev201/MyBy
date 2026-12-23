using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Catalog.Application.Contracts;

public sealed record BrandResponse(
    Guid Id,
    Guid TenantId,
    string Name,
    string Slug,
    string? LogoUrl,
    bool IsActive,
    int SortOrder,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);

public sealed record CreateBrandCommand(
    Guid TenantId,
    string Name,
    string Slug,
    string? LogoUrl,
    int SortOrder = 0,
    bool IsActive = true) : ICommand<BrandResponse>;

public sealed record UpdateBrandCommand(
    Guid TenantId,
    Guid BrandId,
    string Name,
    string Slug,
    string? LogoUrl,
    int SortOrder,
    bool IsActive) : ICommand<BrandResponse>;

public sealed record DeleteBrandCommand(
    Guid TenantId,
    Guid BrandId) : ICommand;

public sealed record GetBrandsQuery(Guid TenantId) : IQuery<IReadOnlyList<BrandResponse>>;

public sealed record GetStorefrontBrandsQuery(string StoreSlug) : IQuery<IReadOnlyList<BrandResponse>>;
