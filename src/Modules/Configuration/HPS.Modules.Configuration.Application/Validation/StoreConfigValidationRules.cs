using System.Text.RegularExpressions;

namespace HPS.Modules.Configuration.Application.Validation;

internal static partial class StoreConfigValidationRules
{
    public const string SupportedSchemaVersion = "1.0";
    public const string ValSchema001Code = "VAL-SCHEMA-001";
    public const string ValSchema002Code = "VAL-SCHEMA-002";
    public const string ValAttr004Code = "VAL-ATTR-004";
    public const string HeaderSlotKey = "header";
    public const int HeaderMaxActiveDropdownFilters = 1;

    public const string AttributeKeyPattern = "^[a-z][a-z0-9_]{1,48}$";
    public const string HexColorPattern = "^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$";
    public const int AttributeDisplayNameMaxLength = 80;

    public const string BuiltInPriceTarget = "built_in:price";
    public const string BuiltInCategoryTarget = "built_in:category";
    public const string BuiltInCategoryDataType = "category";

    public const string DataTypeSelect = "select";
    public const string DataTypeMultiSelect = "multi-select";
    public const string DataTypeRange = "range";
    public const string DataTypeBoolean = "boolean";
    public const string DataTypeText = "text";

    public const string FilterTypeCheckbox = "checkbox";
    public const string FilterTypeRadio = "radio";
    public const string FilterTypeDropdown = "dropdown";
    public const string FilterTypeRangeSlider = "range_slider";
    public const string FilterTypeToggle = "toggle";
    public const string FilterTypePillSelect = "pill_select";
    public const string FilterTypeColorSwatch = "color_swatch";

    public const string SearchWidgetType = "search";
    public const string HexMetaKey = "hex";
    public const string UnknownWidgetId = "<unknown>";
    public const string NavigationTargetTypeUrl = "url";
    public const string NavigationTargetTypeExternal = "external";
    public const string ShippingMethodsSectionKey = "shippingMethods";
    public const string UnsafeScriptFragment = "<script";
    public const string UnsafeJavascriptScheme = "javascript:";
    public const string HtmlTagPattern = "<\\/?[a-zA-Z!][^>]*>";

    public static readonly IReadOnlySet<string> SupportedDataTypes = new HashSet<string>(StringComparer.Ordinal)
    {
        DataTypeSelect,
        DataTypeMultiSelect,
        DataTypeRange,
        DataTypeBoolean,
        DataTypeText
    };

    public static readonly IReadOnlySet<string> AllowedSearchBuiltInFields = new HashSet<string>(StringComparer.Ordinal)
    {
        "title",
        "sku",
        "description"
    };

    public static readonly IReadOnlySet<string> AllowedSearchMatchStrategies = new HashSet<string>(StringComparer.Ordinal)
    {
        "contains",
        "prefix"
    };

    public static readonly IReadOnlySet<string> BuiltInCategoryAllowedFilterTypes = new HashSet<string>(StringComparer.Ordinal)
    {
        FilterTypeCheckbox,
        FilterTypeRadio,
        FilterTypeDropdown,
        FilterTypePillSelect
    };

    public static readonly IReadOnlyDictionary<string, IReadOnlySet<string>> FilterTypeCompatibilityByDataType =
        new Dictionary<string, IReadOnlySet<string>>(StringComparer.Ordinal)
        {
            [DataTypeSelect] = new HashSet<string>(StringComparer.Ordinal)
            {
                FilterTypeCheckbox,
                FilterTypeRadio,
                FilterTypeDropdown,
                FilterTypePillSelect,
                FilterTypeColorSwatch
            },
            [DataTypeMultiSelect] = new HashSet<string>(StringComparer.Ordinal)
            {
                FilterTypeCheckbox,
                FilterTypeDropdown,
                FilterTypePillSelect,
                FilterTypeColorSwatch
            },
            [DataTypeRange] = new HashSet<string>(StringComparer.Ordinal)
            {
                FilterTypeRangeSlider
            },
            [DataTypeBoolean] = new HashSet<string>(StringComparer.Ordinal)
            {
                FilterTypeRadio,
                FilterTypeToggle
            },
            [DataTypeText] = new HashSet<string>(StringComparer.Ordinal)
        };

    public const string ThemeHexColorPattern = "^#[0-9A-Fa-f]{6}$";
    public const double MinimumThemeContrastRatio = 4.5;

    public static readonly IReadOnlySet<string> AllowedThemeFonts = new HashSet<string>(StringComparer.Ordinal)
    {
        "Plus Jakarta Sans",
        "Inter",
        "Playfair Display",
        "DM Sans",
        "Space Grotesk",
        "IBM Plex Sans",
        "Manrope",
        "Outfit",
        "Noto Sans",
        "JetBrains Mono"
    };

    public static readonly IReadOnlySet<string> AllowedCardStyles = new HashSet<string>(StringComparer.Ordinal)
    {
        "flat_minimal",
        "clean_bordered",
        "soft_shadow",
        "frosted_glass"
    };

    public static readonly IReadOnlySet<string> AllowedCardRadii = new HashSet<string>(StringComparer.Ordinal)
    {
        "sharp",
        "soft",
        "rounded",
        "pill"
    };

    public static readonly IReadOnlySet<string> AllowedCardImageRatios = new HashSet<string>(StringComparer.Ordinal)
    {
        "1:1",
        "4:5",
        "4:3"
    };

    public static readonly IReadOnlySet<string> AllowedButtonVariants = new HashSet<string>(StringComparer.Ordinal)
    {
        "solid_sharp",
        "solid_rounded",
        "pill_filled",
        "outline_minimal"
    };

    public static readonly IReadOnlySet<string> AllowedBadgeStyles = new HashSet<string>(StringComparer.Ordinal)
    {
        "soft_pill",
        "solid_tag",
        "outline_mono"
    };

    [GeneratedRegex(ThemeHexColorPattern, RegexOptions.CultureInvariant)]
    public static partial Regex ThemeHexColorRegex();

    [GeneratedRegex(AttributeKeyPattern, RegexOptions.CultureInvariant)]
    public static partial Regex AttributeKeyRegex();

    [GeneratedRegex(HexColorPattern, RegexOptions.CultureInvariant)]
    public static partial Regex HexColorRegex();

    [GeneratedRegex(HtmlTagPattern, RegexOptions.CultureInvariant)]
    public static partial Regex HtmlTagRegex();

    public static bool IsBuiltInTarget(string? target) =>
        string.Equals(target, BuiltInPriceTarget, StringComparison.Ordinal) ||
        string.Equals(target, BuiltInCategoryTarget, StringComparison.Ordinal);
}
