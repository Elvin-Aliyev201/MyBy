namespace HPS.Modules.Discovery.Domain.Models;

public sealed record DiscoveryStoreConfig
{
    public string SchemaVersion { get; init; } = string.Empty;
    public Guid StoreId { get; init; }
    public DiscoveryModulesConfig Modules { get; init; } = new();
    public IReadOnlyList<DiscoveryAttributeConfig> Attributes { get; init; } = [];
    public IReadOnlyList<DiscoveryFilterConfig> Filters { get; init; } = [];
    public IReadOnlyList<DiscoverySearchConfig> Search { get; init; } = [];
    public DiscoveryLayoutConfig Layout { get; init; } = new();
}

public sealed record DiscoveryModulesConfig
{
    public bool Products { get; init; }
    public bool Categories { get; init; }
    public bool Brands { get; init; }
    public bool Attributes { get; init; }
    public bool Filters { get; init; }
    public bool Search { get; init; }
    public bool Cart { get; init; }
    public bool Orders { get; init; }
}

public sealed record DiscoveryAttributeConfig
{
    public string Key { get; init; } = string.Empty;
    public string DisplayName { get; init; } = string.Empty;
    public string DataType { get; init; } = string.Empty;
    public string? Unit { get; init; }
    public IReadOnlyList<DiscoveryAttributeOptionConfig>? Options { get; init; }
    public DiscoveryRangeBoundsConfig? RangeBounds { get; init; }
    public IReadOnlyList<string>? CategoryScope { get; init; }
    public bool Required { get; init; }
    public bool Filterable { get; init; }
    public bool Searchable { get; init; }
}

public sealed record DiscoveryAttributeOptionConfig
{
    public string Value { get; init; } = string.Empty;
    public string Label { get; init; } = string.Empty;
    public IReadOnlyDictionary<string, string>? Meta { get; init; }
}

public sealed record DiscoveryRangeBoundsConfig
{
    public decimal Min { get; init; }
    public decimal Max { get; init; }
    public decimal Step { get; init; }
}

public sealed record DiscoveryFilterConfig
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

public sealed record DiscoverySearchConfig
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

public sealed record DiscoveryLayoutConfig
{
    public IReadOnlyList<string> ActiveSlots { get; init; } = [];
    public IReadOnlyDictionary<string, string>? SlotTitles { get; init; }
}
