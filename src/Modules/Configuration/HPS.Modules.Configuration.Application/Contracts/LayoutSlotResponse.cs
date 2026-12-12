namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record LayoutSlotResponse(
    string SlotKey,
    string DisplayName,
    IReadOnlyList<string> AllowedWidgetTypes,
    int MaxWidgets,
    string LayoutOrientation,
    string ResponsiveBehavior);
