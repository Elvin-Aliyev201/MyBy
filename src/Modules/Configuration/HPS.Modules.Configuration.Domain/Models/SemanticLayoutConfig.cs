namespace HPS.Modules.Configuration.Domain.Models;

public sealed record SemanticLayoutConfig
{
    public HeaderZoneConfig? Header { get; init; }
    public MainZoneConfig? Main { get; init; }
    public PdpZoneConfig? Pdp { get; init; }
    public AsideZoneConfig? Aside { get; init; }
    public FooterZoneConfig? Footer { get; init; }
}

public sealed record HeaderUtilityLinkConfig
{
    public string Label { get; init; } = string.Empty;
    public string Url { get; init; } = string.Empty;
}

public sealed record HeaderZoneConfig
{
    public bool AnnouncementEnabled { get; init; }
    public string? AnnouncementText { get; init; }
    public string? AnnouncementCtaLabel { get; init; }
    public string? AnnouncementCtaUrl { get; init; }
    public bool? UtilityBarEnabled { get; init; }
    public string? UtilityPhone { get; init; }
    public string? UtilityLocation { get; init; }
    public string? UtilityHours { get; init; }
    public IReadOnlyList<HeaderUtilityLinkConfig>? UtilityLinks { get; init; }
    public string Height { get; init; } = "standard";
    public int? HeightPx { get; init; }
    public int? MaxWidthPx { get; init; }
    public int? PaddingX { get; init; }
    public bool Sticky { get; init; } = true;
    public bool Glass { get; init; }
    public bool ShowCategoryRibbon { get; init; } = true;
    public string? LayoutVariant { get; init; }
    public bool? TransparentOverlay { get; init; }
    public IReadOnlyList<string>? AnnouncementMessages { get; init; }
    public int? AnnouncementIntervalSec { get; init; }
    public bool? EnableMegaMenu { get; init; }
    public string? MegaMenuPromoTitle { get; init; }
    public string? MegaMenuPromoSubtitle { get; init; }
    public string? MegaMenuPromoCtaLabel { get; init; }
    public string? MegaMenuPromoCtaUrl { get; init; }
    public string? BackgroundImageUrl { get; init; }
    public string? BackgroundVideoUrl { get; init; }
    public int? BackgroundOverlayOpacity { get; init; }
    public string? BackgroundColor { get; init; }
    public string? TextColor { get; init; }
    public string? AccentColor { get; init; }
    public string? BorderColor { get; init; }
    public string? BackgroundGradient { get; init; }
    public string? DividerBottom { get; init; }
    public string? DividerColor { get; init; }
    public int? DividerHeightPx { get; init; }
    public IReadOnlyList<SemanticBlockConfig>? LeftBlocks { get; init; }
    public IReadOnlyList<SemanticBlockConfig>? CenterBlocks { get; init; }
    public IReadOnlyList<SemanticBlockConfig>? RightBlocks { get; init; }
}

public sealed record MainZoneConfig
{
    public int? MaxWidthPx { get; init; }
    public int? SectionGapPx { get; init; }
    public int? PaddingY { get; init; }
    public IReadOnlyList<SemanticBlockConfig>? Sections { get; init; }
}

public sealed record PdpZoneConfig
{
    public string GalleryLayout { get; init; } = "thumbnails_bottom";
    public string? LayoutVariant { get; init; }
    public int? MaxWidthPx { get; init; }
    public int? GalleryWidthPercent { get; init; }
    public IReadOnlyList<SemanticBlockConfig>? Blocks { get; init; }
}

public sealed record AsideZoneConfig
{
    public string SidebarPosition { get; init; } = "left";
    public string? FilterLayoutVariant { get; init; }
    public int? SidebarWidthPx { get; init; }
    public int? CartDrawerWidthPx { get; init; }
    public IReadOnlyList<SemanticBlockConfig>? SidebarBlocks { get; init; }
    public IReadOnlyList<SemanticBlockConfig>? CartDrawerBlocks { get; init; }
}

public sealed record FooterZoneConfig
{
    public int ColumnsDesktop { get; init; } = 4;
    public string Tone { get; init; } = "surface";
    public string? LayoutVariant { get; init; }
    public int? MaxWidthPx { get; init; }
    public int? PaddingY { get; init; }
    public string? CopyrightText { get; init; }
    public bool ShowPoweredBy { get; init; } = true;
    public string? BackgroundImageUrl { get; init; }
    public string? BackgroundVideoUrl { get; init; }
    public int? BackgroundOverlayOpacity { get; init; }
    public string? BackgroundColor { get; init; }
    public string? TextColor { get; init; }
    public string? AccentColor { get; init; }
    public string? BorderColor { get; init; }
    public string? BackgroundGradient { get; init; }
    public string? DividerTop { get; init; }
    public string? DividerColor { get; init; }
    public int? DividerHeightPx { get; init; }
    public IReadOnlyList<SemanticBlockConfig>? Blocks { get; init; }
}

public sealed record SemanticSlideConfig
{
    public string Id { get; init; } = string.Empty;
    public string? BadgeText { get; init; }
    public string? Title { get; init; }
    public string? Subtitle { get; init; }
    public string? ImageUrl { get; init; }
    public string? CtaLabel { get; init; }
    public string? CtaUrl { get; init; }
}

public sealed record SemanticBlockStyleConfig
{
    public string? ColorSchemeId { get; init; }
    public string? Width { get; init; }
    public string? PaddingY { get; init; }
    public int? OverlayOpacity { get; init; }
    public string? DividerTop { get; init; }
    public string? DividerBottom { get; init; }
    public string? BackgroundPattern { get; init; }
    public string? BackgroundImageUrl { get; init; }
    public string? BackgroundVideoUrl { get; init; }
    public string? BackgroundColor { get; init; }
    public string? SurfaceColor { get; init; }
    public string? TextColor { get; init; }
    public string? AccentColor { get; init; }
    public string? BorderColor { get; init; }
    public string? BackgroundGradient { get; init; }
    public int? PaddingYCustomPx { get; init; }
    public int? BorderWidthPx { get; init; }
    public string? BorderStyle { get; init; }
    public int? BorderRadiusPx { get; init; }
    public string? ShadowPreset { get; init; }
    public string? HeadingFont { get; init; }
    public string? BodyFont { get; init; }
    public string? DividerTopColor { get; init; }
    public string? DividerBottomColor { get; init; }
    public int? DividerHeightPx { get; init; }
    public int? DividerStrokeWidth { get; init; }
}

public sealed record SemanticBlockConfig
{
    public string Id { get; init; } = string.Empty;
    public string Type { get; init; } = string.Empty;
    public string? Title { get; init; }
    public string? Subtitle { get; init; }
    public string? BadgeText { get; init; }
    public string? BodyText { get; init; }
    public string? ImageUrl { get; init; }
    public string? VideoUrl { get; init; }
    public string? IconId { get; init; }
    public string? LottieUrl { get; init; }
    public string? CtaLabel { get; init; }
    public string? CtaUrl { get; init; }
    public int ColumnsDesktop { get; init; } = 1;
    public int ColumnsTablet { get; init; } = 1;
    public int ColumnsMobile { get; init; } = 1;
    public decimal? ThresholdAmount { get; init; }
    public string? VariantStyle { get; init; }
    public IReadOnlyList<SemanticSlideConfig>? Slides { get; init; }
    public int? AutoplayIntervalMs { get; init; }
    public bool VisibleDesktop { get; init; } = true;
    public bool VisibleMobile { get; init; } = true;
    public bool Enabled { get; init; } = true;
    public SemanticBlockStyleConfig? SectionStyle { get; init; }
}
