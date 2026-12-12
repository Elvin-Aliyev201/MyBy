namespace HPS.Modules.Configuration.Domain.Models;

public sealed record AttributeDefinitionConfig
{
    public string Key { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public string DataType { get; init; } = string.Empty;
    public string? Unit { get; init; }
    public IReadOnlyList<AttributeOptionConfig>? Options { get; init; }
    public RangeBoundsConfig? RangeBounds { get; init; }
    public IReadOnlyList<string>? CategoryScope { get; init; }
    public bool Required { get; init; }
    public bool Filterable { get; init; }
    public bool Searchable { get; init; }
}
