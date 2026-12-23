using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.PlatformAdmin.Domain.Entities;

public sealed class PlatformSetting : AggregateRoot, IAuditableEntity
{
    private PlatformSetting()
    {
    }

    private PlatformSetting(
        Guid id,
        string key,
        string value,
        string? description,
        Guid? updatedByUserId)
        : base(id)
    {
        Key = key.Trim().ToLowerInvariant();
        Value = value.Trim();
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        UpdatedByUserId = updatedByUserId;
    }

    public string Key { get; private set; } = string.Empty;
    public string Value { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public Guid? UpdatedByUserId { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static PlatformSetting Create(
        string key,
        string value,
        string? description = null,
        Guid? updatedByUserId = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(key);
        ArgumentNullException.ThrowIfNull(value);

        return new PlatformSetting(Guid.NewGuid(), key, value, description, updatedByUserId);
    }

    public void UpdateValue(string value, Guid? updatedByUserId)
    {
        ArgumentNullException.ThrowIfNull(value);
        Value = value.Trim();
        UpdatedByUserId = updatedByUserId;
    }
}
