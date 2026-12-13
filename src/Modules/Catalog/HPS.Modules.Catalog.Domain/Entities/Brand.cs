using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Catalog.Domain.Entities;

public sealed class Brand : AggregateRoot, IAuditableEntity
{
    private Brand()
    {
    }

    private Brand(
        Guid id,
        Guid tenantId,
        string name,
        string slug,
        string? logoUrl,
        int sortOrder,
        bool isActive)
        : base(id)
    {
        TenantId = tenantId;
        Name = name.Trim();
        Slug = slug.Trim().ToLowerInvariant();
        NormalizedSlug = slug.Trim().ToUpperInvariant();
        LogoUrl = string.IsNullOrWhiteSpace(logoUrl) ? null : logoUrl.Trim();
        SortOrder = sortOrder;
        IsActive = isActive;
    }

    public Guid TenantId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string Slug { get; private set; } = string.Empty;
    public string NormalizedSlug { get; private set; } = string.Empty;
    public string? LogoUrl { get; private set; }
    public bool IsActive { get; private set; }
    public int SortOrder { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static Brand Create(
        Guid tenantId,
        string name,
        string slug,
        string? logoUrl,
        int sortOrder = 0,
        bool isActive = true)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        ArgumentException.ThrowIfNullOrWhiteSpace(slug);

        return new Brand(
            Guid.NewGuid(),
            tenantId,
            name,
            slug,
            logoUrl,
            sortOrder,
            isActive);
    }

    public void Update(
        string name,
        string slug,
        string? logoUrl,
        int sortOrder,
        bool isActive)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        ArgumentException.ThrowIfNullOrWhiteSpace(slug);

        Name = name.Trim();
        Slug = slug.Trim().ToLowerInvariant();
        NormalizedSlug = slug.Trim().ToUpperInvariant();
        LogoUrl = string.IsNullOrWhiteSpace(logoUrl) ? null : logoUrl.Trim();
        SortOrder = sortOrder;
        IsActive = isActive;
    }
}
