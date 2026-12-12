namespace HPS.Modules.Configuration.Domain.Models;

public sealed record LayoutConfig
{
    public IReadOnlyList<string> ActiveSlots { get; init; } = [];
    public IReadOnlyDictionary<string, string>? SlotTitles { get; init; }
}
