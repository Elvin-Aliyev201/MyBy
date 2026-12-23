namespace HPS.Modules.Configuration.Domain.Models;

public sealed record ThemeConfig
{
    public string? PresetId { get; init; }
    public ThemeColorsConfig? Colors { get; init; }
    public ThemeTypographyConfig? Typography { get; init; }
    public ThemeComponentsConfig? Components { get; init; }
    public ThemeEffectsConfig? Effects { get; init; }
    public IReadOnlyList<ThemeColorSchemeConfig>? ColorSchemes { get; init; }
    public ThemeShapeConfig? Shape { get; init; }
    public ThemeProductCardConfig? ProductCard { get; init; }
    public string? Density { get; init; }
    public string? MotionPreset { get; init; }
}

public sealed record ThemeColorSchemeConfig
{
    public string Id { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Background { get; init; } = string.Empty;
    public string Surface { get; init; } = string.Empty;
    public string TextPrimary { get; init; } = string.Empty;
    public string TextSecondary { get; init; } = string.Empty;
    public string Primary { get; init; } = string.Empty;
    public string OnPrimary { get; init; } = string.Empty;
    public string Border { get; init; } = string.Empty;
    public string? BackgroundGradient { get; init; }
}

public sealed record ThemeShapeConfig
{
    public int? ButtonRadiusPx { get; init; }
    public int? CardRadiusPx { get; init; }
    public int? InputRadiusPx { get; init; }
    public int? BadgeRadiusPx { get; init; }
    public int? BorderWidthPx { get; init; }
    public string? ShadowPreset { get; init; }
}

public sealed record ThemeColorsConfig
{
    public string Background { get; init; } = string.Empty;
    public string Surface { get; init; } = string.Empty;
    public string Primary { get; init; } = string.Empty;
    public string OnPrimary { get; init; } = string.Empty;
    public string Accent { get; init; } = string.Empty;
    public string TextPrimary { get; init; } = string.Empty;
    public string TextSecondary { get; init; } = string.Empty;
    public string Border { get; init; } = string.Empty;
}

public sealed record ThemeTypographyConfig
{
    public string HeadingFont { get; init; } = string.Empty;
    public string BodyFont { get; init; } = string.Empty;
    public string MonoFont { get; init; } = string.Empty;
    public string? LabelFont { get; init; }
    public int? BaseSizePx { get; init; }
    public decimal? ScaleRatio { get; init; }
    public int? HeadingWeight { get; init; }
    public int? BodyWeight { get; init; }
    public int? LabelWeight { get; init; }
    public decimal? HeadingLetterSpacingEm { get; init; }
    public decimal? LabelLetterSpacingEm { get; init; }
    public string? HeadingTextTransform { get; init; }
    public string? LabelTextTransform { get; init; }
}

public sealed record ThemeComponentsConfig
{
    public string CardStyle { get; init; } = string.Empty;
    public string CardRadius { get; init; } = string.Empty;
    public string CardImageRatio { get; init; } = string.Empty;
    public string ButtonVariant { get; init; } = string.Empty;
    public string BadgeStyle { get; init; } = string.Empty;
}

public sealed record ThemeEffectsConfig
{
    public bool EnableGlassmorphism { get; init; } = true;
}

public sealed record ThemeProductCardConfig
{
    public string? ImageFit { get; init; }
    public int? ImagePaddingPx { get; init; }
    public string? HoverEffect { get; init; }
    public string? TextAlign { get; init; }
    public int? TitleMaxLines { get; init; }
    public bool? ShowSwatches { get; init; }
    public bool? ShowQuickAdd { get; init; }
    public bool? ShowRating { get; init; }
    public bool? ShowCompareAtPrice { get; init; }
    public bool? ShowDiscountBadge { get; init; }
    public bool? ShowNewBadge { get; init; }
    public bool? ShowLowStockBadge { get; init; }
    public string? BadgePosition { get; init; }
    public int? DesktopColumns { get; init; }
    public int? MobileColumns { get; init; }
    public int? GridGapPx { get; init; }
    public bool? ShowInstallmentBadge { get; init; }
    public int? InstallmentMonths { get; init; }
    public bool? ShowFreeShippingBadge { get; init; }
    public decimal? FreeShippingThreshold { get; init; }
    public bool? ShowQuickView { get; init; }
}
