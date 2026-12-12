namespace HPS.Modules.Configuration.Domain.Models;

public sealed record NavigationItemConfig
{
    public string Id { get; init; } = string.Empty;
    public string Label { get; init; } = string.Empty;
    public string TargetType { get; init; } = string.Empty;
    public string TargetValue { get; init; } = string.Empty;
    public string? PageTitle { get; init; }
    public string? PageContent { get; init; }
    public string PlacementSlot { get; init; } = string.Empty;
    public int SortOrder { get; init; }
    public bool Enabled { get; init; } = true;
}
