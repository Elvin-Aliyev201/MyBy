namespace HPS.Modules.Configuration.Domain.Models;

public sealed record StoreConfigDocument
{
    public string SchemaVersion { get; init; } = string.Empty;
    public Guid StoreId { get; init; }
    public ModulesConfig Modules { get; init; } = new();
    public IReadOnlyList<AttributeDefinitionConfig> Attributes { get; init; } = [];
    public IReadOnlyList<FilterWidgetConfig> Filters { get; init; } = [];
    public IReadOnlyList<SearchWidgetConfig> Search { get; init; } = [];
    public IReadOnlyList<NavigationItemConfig>? Navigation { get; init; }
    public IReadOnlyList<BannerWidgetConfig>? Banners { get; init; }
    public IReadOnlyList<ShippingMethodConfig>? ShippingMethods { get; init; }
    public SupportConfig? Support { get; init; }
    public ThemeConfig? Theme { get; init; }
    public LayoutConfig Layout { get; init; } = new();
    public SemanticLayoutConfig? SemanticLayout { get; init; }
}
