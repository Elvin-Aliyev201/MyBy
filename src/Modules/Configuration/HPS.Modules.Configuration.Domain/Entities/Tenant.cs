using HPS.BuildingBlocks.Domain.Primitives;
using HPS.Modules.Configuration.Domain.Enums;

namespace HPS.Modules.Configuration.Domain.Entities;

public sealed class Tenant : AggregateRoot, IAuditableEntity
{
    private Tenant()
    {
    }

    private Tenant(
        Guid id,
        Guid ownerUserId,
        string slug,
        string name)
        : base(id)
    {
        OwnerUserId = ownerUserId;
        Slug = slug.Trim().ToLowerInvariant();
        NormalizedSlug = slug.Trim().ToUpperInvariant();
        Name = name.Trim();
        Status = TenantStatus.Active;
    }

    public Guid OwnerUserId { get; private set; }
    public string Slug { get; private set; } = string.Empty;
    public string NormalizedSlug { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string? LogoUrl { get; private set; }
    public string? FaviconUrl { get; private set; }
    public TenantStatus Status { get; private set; }
    public Guid? ActiveConfigVersionId { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public bool IsActive => Status == TenantStatus.Active;

    public static Tenant Create(Guid ownerUserId, string slug, string name)
    {
        if (ownerUserId == Guid.Empty)
        {
            throw new ArgumentException("Owner user id cannot be empty.", nameof(ownerUserId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(slug);
        ArgumentException.ThrowIfNullOrWhiteSpace(name);

        return new Tenant(Guid.NewGuid(), ownerUserId, slug, name);
    }

    public void ActivateConfigVersion(Guid versionId)
    {
        if (versionId == Guid.Empty)
        {
            throw new ArgumentException("Version id cannot be empty.", nameof(versionId));
        }

        ActiveConfigVersionId = versionId;
    }

    public void Suspend()
    {
        Status = TenantStatus.Suspended;
    }

    public void Activate()
    {
        Status = TenantStatus.Active;
    }

    public void Rename(string name)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);
        Name = name.Trim();
    }

    public void UpdateBranding(string? logoUrl, string? faviconUrl)
    {
        LogoUrl = NormalizeOptionalUrl(logoUrl);
        FaviconUrl = NormalizeOptionalUrl(faviconUrl);
    }

    private static string? NormalizeOptionalUrl(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        return value.Trim();
    }
}
