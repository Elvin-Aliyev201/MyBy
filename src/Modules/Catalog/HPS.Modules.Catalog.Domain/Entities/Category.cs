using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Catalog.Domain.Entities;

public sealed class Category : AggregateRoot, IAuditableEntity
{
    private Category()
    {
    }

    private Category(
        Guid id,
        Guid tenantId,
        Guid? parentId,
        string slug,
        string displayName,
        int sortOrder,
        bool isActive)
        : base(id)
    {
        TenantId = tenantId;
        ParentId = parentId;
        Slug = slug.Trim().ToLowerInvariant();
        NormalizedSlug = slug.Trim().ToUpperInvariant();
        DisplayName = displayName.Trim();
        SortOrder = sortOrder;
        IsActive = isActive;
    }

    public Guid TenantId { get; private set; }
    public Guid? ParentId { get; private set; }
    public string Slug { get; private set; } = string.Empty;
    public string NormalizedSlug { get; private set; } = string.Empty;
    public string DisplayName { get; private set; } = string.Empty;
    public int SortOrder { get; private set; }
    public bool IsActive { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static Category Create(
        Guid tenantId,
        Guid? parentId,
        string slug,
        string displayName,
        int sortOrder,
        bool isActive = true)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(slug);
        ArgumentException.ThrowIfNullOrWhiteSpace(displayName);

        return new Category(
            Guid.NewGuid(),
            tenantId,
            parentId,
            slug,
            displayName,
            sortOrder,
            isActive);
    }

    public void Update(
        Guid? parentId,
        string slug,
        string displayName,
        int sortOrder,
        bool isActive)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(slug);
        ArgumentException.ThrowIfNullOrWhiteSpace(displayName);

        ParentId = parentId;
        Slug = slug.Trim().ToLowerInvariant();
        NormalizedSlug = slug.Trim().ToUpperInvariant();
        DisplayName = displayName.Trim();
        SortOrder = sortOrder;
        IsActive = isActive;
    }

    public void Activate()
    {
        IsActive = true;
    }

    public void Deactivate()
    {
        IsActive = false;
    }
}
