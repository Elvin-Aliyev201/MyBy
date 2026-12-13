namespace HPS.Modules.Configuration.Domain.Models;

public sealed record ThemeConfig
{
    public string? PresetId { get; init; }
    public ThemeColorsConfig? Colors { get; init; }
    public ThemeTypographyConfig? Typography { get; init; }
    public ThemeComponentsConfig? Components { get; init; }
    public ThemeEffectsConfig? Effects { get; init; }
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
