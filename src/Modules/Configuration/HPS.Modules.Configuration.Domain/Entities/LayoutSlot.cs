using System.Text.Json;
using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Configuration.Domain.Entities;

public sealed class LayoutSlot : Entity
{
    private LayoutSlot()
    {
    }

    private LayoutSlot(
        Guid id,
        string slotKey,
        string displayName,
        string allowedWidgetTypesJson,
        int maxWidgets,
        string layoutOrientation,
        string responsiveBehavior)
        : base(id)
    {
        SlotKey = slotKey;
        DisplayName = displayName;
        AllowedWidgetTypesJson = allowedWidgetTypesJson;
        MaxWidgets = maxWidgets;
        LayoutOrientation = layoutOrientation;
        ResponsiveBehavior = responsiveBehavior;
    }

    public string SlotKey { get; private set; } = string.Empty;
    public string DisplayName { get; private set; } = string.Empty;
    public string AllowedWidgetTypesJson { get; private set; } = string.Empty;
    public int MaxWidgets { get; private set; }
    public string LayoutOrientation { get; private set; } = string.Empty;
    public string ResponsiveBehavior { get; private set; } = string.Empty;

    public static LayoutSlot Create(
        string slotKey,
        string displayName,
        string allowedWidgetTypesJson,
        int maxWidgets,
        string layoutOrientation,
        string responsiveBehavior) =>
        Create(
            Guid.NewGuid(),
            slotKey,
            displayName,
            allowedWidgetTypesJson,
            maxWidgets,
            layoutOrientation,
            responsiveBehavior);

    public static LayoutSlot Create(
        Guid id,
        string slotKey,
        string displayName,
        string allowedWidgetTypesJson,
        int maxWidgets,
        string layoutOrientation,
        string responsiveBehavior)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(slotKey);
        ArgumentException.ThrowIfNullOrWhiteSpace(displayName);
        ArgumentException.ThrowIfNullOrWhiteSpace(allowedWidgetTypesJson);
        ArgumentException.ThrowIfNullOrWhiteSpace(layoutOrientation);
        ArgumentException.ThrowIfNullOrWhiteSpace(responsiveBehavior);

        if (maxWidgets < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(maxWidgets));
        }

        return new LayoutSlot(
            id,
            slotKey.Trim().ToLowerInvariant(),
            displayName.Trim(),
            allowedWidgetTypesJson,
            maxWidgets,
            layoutOrientation.Trim().ToLowerInvariant(),
            responsiveBehavior.Trim());
    }

    public IReadOnlyList<string> GetAllowedWidgetTypes() =>
        JsonSerializer.Deserialize<string[]>(AllowedWidgetTypesJson) ?? [];
}
