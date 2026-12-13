namespace HPS.Modules.Configuration.Domain.Models;

public sealed record FilterWidgetConfig
{
    public string Id { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public IReadOnlyList<string> TargetAttributes { get; init; } = [];
    public string FilterType { get; init; } = string.Empty;
    public string PlacementSlot { get; init; } = string.Empty;
    public IReadOnlyList<string>? CategoryScope { get; init; }
    public int SortOrder { get; init; }
    public bool CollapsedByDefault { get; init; }
    public bool Enabled { get; init; }
}
