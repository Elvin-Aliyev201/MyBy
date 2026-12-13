namespace HPS.Modules.Configuration.Domain.Models;

public sealed record AttributeOptionConfig
{
    public string Value { get; init; } = string.Empty;
    public string Label { get; init; } = string.Empty;
    public IReadOnlyDictionary<string, string>? Meta { get; init; }
}
