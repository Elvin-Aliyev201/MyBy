namespace HPS.Modules.Configuration.Domain.Models;

public sealed record SearchWidgetConfig
{
    public string Id { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public string Placeholder { get; init; } = string.Empty;
    public IReadOnlyList<string> BuiltInFields { get; init; } = [];
    public IReadOnlyList<string> TargetAttributes { get; init; } = [];
    public string PlacementSlot { get; init; } = string.Empty;
    public string MatchStrategy { get; init; } = string.Empty;
    public int MinChars { get; init; } = 2;
    public int SortOrder { get; init; }
    public bool Enabled { get; init; }
}
