namespace HPS.Modules.Configuration.Domain.Models;

public sealed record BannerWidgetConfig
{
    public string Id { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string? Subtitle { get; init; }
    public string? BadgeText { get; init; }
    public string? ImageUrl { get; init; }
    public string? CtaLabel { get; init; }
    public string? CtaUrl { get; init; }
    public string PlacementSlot { get; init; } = string.Empty;
    public int SortOrder { get; init; }
    public bool Enabled { get; init; } = true;
}
