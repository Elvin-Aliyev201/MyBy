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
