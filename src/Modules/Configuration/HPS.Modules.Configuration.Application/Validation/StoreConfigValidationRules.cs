using System.Text.RegularExpressions;

namespace HPS.Modules.Configuration.Application.Validation;

internal static partial class StoreConfigValidationRules
{
    public const string SupportedSchemaVersion = "1.0";
    public const string SupportedSchemaVersionV2 = "2.0";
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

    public static readonly IReadOnlySet<string> SupportedSchemaVersions = new HashSet<string>(StringComparer.Ordinal)
    {
        SupportedSchemaVersion,
        SupportedSchemaVersionV2
    };

    public const int HeaderSubZoneMaxBlocks = 8;
    public const int MainZoneMaxBlocks = 32;
    public const int PdpZoneMaxBlocks = 20;
    public const int SidebarZoneMaxBlocks = 16;
    public const int CartDrawerZoneMaxBlocks = 12;
    public const int FooterZoneMaxBlocks = 10;
    public const int FooterMinColumnsDesktop = 1;
    public const int FooterMaxColumnsDesktop = 4;
    public const int SemanticBlockMinColumns = 1;
    public const int SemanticBlockMaxColumnsDesktop = 4;
    public const int SemanticBlockMaxColumnsCompact = 2;
    public const int HeroSliderMaxSlides = 16;
    public const int HeroSliderMinAutoplayMs = 2000;
    public const int HeroSliderMaxAutoplayMs = 15000;
    public const int HeaderMinHeightPx = 48;
    public const int HeaderMaxHeightPx = 120;
    public const int HeaderMinPaddingX = 8;
    public const int HeaderMaxPaddingX = 64;
    public const int ZoneMinMaxWidthPx = 960;
    public const int ZoneMaxMaxWidthPx = 1920;
    public const int MainMinSectionGapPx = 12;
    public const int MainMaxSectionGapPx = 80;
    public const int MainMinPaddingY = 12;
    public const int MainMaxPaddingY = 80;
    public const int PdpMinGalleryWidthPercent = 35;
    public const int PdpMaxGalleryWidthPercent = 65;
    public const int SidebarMinWidthPx = 200;
    public const int SidebarMaxWidthPx = 420;
    public const int CartDrawerMinWidthPx = 340;
    public const int CartDrawerMaxWidthPx = 640;
    public const int FooterMinPaddingY = 16;
    public const int FooterMaxPaddingY = 96;
    public const int HeaderMaxAnnouncementMessages = 10;
    public const int HeaderMinAnnouncementIntervalSec = 2;
    public const int HeaderMaxAnnouncementIntervalSec = 30;
    public const int ProductCardMinImagePaddingPx = 0;
    public const int ProductCardMaxImagePaddingPx = 48;
    public const int ProductCardMinTitleMaxLines = 1;
    public const int ProductCardMaxTitleMaxLines = 4;
    public const int ProductCardMinDesktopColumns = 2;
    public const int ProductCardMaxDesktopColumns = 6;
    public const int ProductCardMinMobileColumns = 1;
    public const int ProductCardMaxMobileColumns = 3;
    public const int ProductCardMinGridGapPx = 0;
    public const int ProductCardMaxGridGapPx = 48;
    public const int ProductCardMinInstallmentMonths = 2;
    public const int ProductCardMaxInstallmentMonths = 36;
    public const int AtomsMinDividerThicknessPx = 1;
    public const int AtomsMaxDividerThicknessPx = 8;
    public const int SectionMinPaddingYCustomPx = 0;
    public const int SectionMaxPaddingYCustomPx = 160;
    public const int SectionMinBorderWidthPx = 0;
    public const int SectionMaxBorderWidthPx = 8;
    public const int SectionMinBorderRadiusPx = 0;
    public const int SectionMaxBorderRadiusPx = 48;
    public const int DividerMinHeightPx = 4;
    public const int DividerMaxHeightPx = 120;
    public const int DividerMinStrokeWidth = 1;
    public const int DividerMaxStrokeWidth = 8;

    public static readonly IReadOnlySet<string> AllowedBorderStyles = new HashSet<string>(StringComparer.Ordinal)
    {
        "none",
        "solid",
        "dashed",
        "dotted",
        "double"
    };

    public const string SemanticBlockLogo = "logo";
    public const string SemanticBlockCartTrigger = "cart_trigger";
    public const string SemanticBlockCatalogExplorer = "catalog_explorer";
    public const string SemanticBlockProductSummary = "product_summary";
    public const string SemanticBlockBuyActions = "buy_actions";
    public const string SemanticBlockCartItemsList = "cart_items_list";
    public const string SemanticBlockCartSummaryFooter = "cart_summary_footer";

    public static readonly IReadOnlySet<string> AllowedHeaderHeights = new HashSet<string>(StringComparer.Ordinal)
    {
        "compact",
        "standard",
        "tall"
    };

    public static readonly IReadOnlySet<string> AllowedHeaderLayoutVariants = new HashSet<string>(StringComparer.Ordinal)
    {
        "default",
        "centered_logo",
        "split_nav",
        "minimal",
        "classic",
        "retail_two_row",
        "retail_marketplace",
        "luxury_editorial",
        "floating_pill",
        "double_deck"
    };

    public static readonly IReadOnlySet<string> AllowedProductCardArchitectures = new HashSet<string>(StringComparer.Ordinal)
    {
        "tech_spec_card",
        "editorial_poster",
        "minimal_gallery",
        "compact_deal_tile"
    };

    public static readonly IReadOnlySet<string> AllowedProductCardImageFits = new HashSet<string>(StringComparer.Ordinal)
    {
        "cover",
        "contain"
    };

    public static readonly IReadOnlySet<string> AllowedProductCardHoverEffects = new HashSet<string>(StringComparer.Ordinal)
    {
        "none",
        "zoom",
        "swap_image",
        "second_image",
        "lift"
    };

    public static readonly IReadOnlySet<string> AllowedProductCardTextAligns = new HashSet<string>(StringComparer.Ordinal)
    {
        "left",
        "center",
        "right"
    };

    public static readonly IReadOnlySet<string> AllowedProductCardBadgePositions = new HashSet<string>(StringComparer.Ordinal)
    {
        "top_left",
        "top_right",
        "bottom_left",
        "bottom_right",
        "inline"
    };

    public static readonly IReadOnlySet<string> AllowedPdpGalleryLayouts = new HashSet<string>(StringComparer.Ordinal)
    {
        "thumbnails_bottom",
        "thumbnails_left",
        "stack"
    };

    public static readonly IReadOnlySet<string> AllowedPdpLayoutVariants = new HashSet<string>(StringComparer.Ordinal)
    {
        "retail_classic",
        "luxury_sticky_stack",
        "centered_showcase"
    };

    public static readonly IReadOnlySet<string> AllowedSidebarPositions = new HashSet<string>(StringComparer.Ordinal)
    {
        "left",
        "right",
        "both",
        "none"
    };

    public static readonly IReadOnlySet<string> AllowedFilterLayoutVariants = new HashSet<string>(StringComparer.Ordinal)
    {
        "left_sidebar",
        "top_drawer",
        "inline_pills"
    };

    public static readonly IReadOnlySet<string> AllowedFooterTones = new HashSet<string>(StringComparer.Ordinal)
    {
        "surface",
        "dark",
        "glass"
    };

    public static readonly IReadOnlySet<string> AllowedFooterLayoutVariants = new HashSet<string>(StringComparer.Ordinal)
    {
        "multi_column_retail",
        "minimal_editorial",
        "newsletter_split"
    };

    public static readonly IReadOnlySet<string> AllowedHeroVariantStyles = new HashSet<string>(StringComparer.Ordinal)
    {
        "marketplace_triad",
        "editorial_fullbleed",
        "promo_mosaic",
        "split_classic",
        "split_magazine",
        "bento_showcase"
    };

    public static readonly IReadOnlySet<string> AllowedCategoryVariantStyles = new HashSet<string>(StringComparer.Ordinal)
    {
        "bento_mosaic",
        "circle_strip",
        "editorial_cards"
    };

    public static readonly IReadOnlySet<string> AllowedHeaderBlockTypes = new HashSet<string>(StringComparer.Ordinal)
    {
        "logo",
        "catalog_button",
        "search_bar",
        "nav_links",
        "header_filters",
        "help_trigger",
        "language_switcher",
        "account_trigger",
        "wishlist_trigger",
        "cart_trigger",
        "cta_button"
    };

    public static readonly IReadOnlySet<string> AllowedMainBlockTypes = new HashSet<string>(StringComparer.Ordinal)
    {
        "hero_banner",
        "hero_slider",
        "video_hero",
        "split_editorial",
        "promo_split",
        "category_bento",
        "brand_marquee",
        "trust_badges",
        "featured_products",
        "tabbed_products",
        "story_strip",
        "flash_deal_carousel",
        "horizontal_product_rail",
        "promo_bento_grid",
        "recently_viewed",
        "testimonials_strip",
        "catalog_explorer",
        "faq_accordion",
        "newsletter_cta",
        "section_divider",
        "section_spacer"
    };

    public static readonly IReadOnlySet<string> AllowedPdpBlockTypes = new HashSet<string>(StringComparer.Ordinal)
    {
        "breadcrumb_trail",
        "product_summary",
        "variant_selector",
        "buy_actions",
        "trust_strip",
        "spec_table",
        "usage_guide",
        "reviews_section",
        "related_products"
    };

    public static readonly IReadOnlySet<string> AllowedSidebarBlockTypes = new HashSet<string>(StringComparer.Ordinal)
    {
        "sidebar_search",
        "filter_group",
        "sidebar_promo_card"
    };

    public static readonly IReadOnlySet<string> AllowedCartDrawerBlockTypes = new HashSet<string>(StringComparer.Ordinal)
    {
        "cart_free_shipping_bar",
        "cart_items_list",
        "cart_coupon_hint",
        "cart_upsell_strip",
        "cart_summary_footer"
    };

    public static readonly IReadOnlySet<string> AllowedFooterBlockTypes = new HashSet<string>(StringComparer.Ordinal)
    {
        "brand_about_column",
        "footer_nav_column",
        "contact_hours_column",
        "payment_badges_column"
    };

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
    public const string SafeFontFamilyPattern = "^[A-Za-z0-9][A-Za-z0-9\\s\\-]{0,63}$";
    public const double MinimumThemeContrastRatio = 4.5;
    public const int ThemeMaxColorSchemes = 12;
    public const int ThemeMinBaseSizePx = 12;
    public const int ThemeMaxBaseSizePx = 22;
    public const decimal ThemeMinScaleRatio = 1.05m;
    public const decimal ThemeMaxScaleRatio = 1.6m;
    public const int ThemeMinFontWeight = 100;
    public const int ThemeMaxFontWeight = 900;
    public const decimal ThemeMinLetterSpacingEm = -0.1m;
    public const decimal ThemeMaxLetterSpacingEm = 0.3m;
    public const int ThemeMinRadiusPx = 0;
    public const int ThemeMaxRadiusPx = 32;
    public const int ThemeMinBorderWidthPx = 0;
    public const int ThemeMaxBorderWidthPx = 3;
    public const int SectionOverlayMinOpacity = 0;
    public const int SectionOverlayMaxOpacity = 90;

    public static readonly IReadOnlySet<string> AllowedTextTransforms = new HashSet<string>(StringComparer.Ordinal)
    {
        "none",
        "uppercase",
        "capitalize"
    };

    public static readonly IReadOnlySet<string> AllowedShadowPresets = new HashSet<string>(StringComparer.Ordinal)
    {
        "none",
        "soft",
        "medium",
        "hard"
    };

    public static readonly IReadOnlySet<string> AllowedThemeDensities = new HashSet<string>(StringComparer.Ordinal)
    {
        "compact",
        "default",
        "airy",
        "editorial"
    };

    public static readonly IReadOnlySet<string> AllowedMotionPresets = new HashSet<string>(StringComparer.Ordinal)
    {
        "none",
        "subtle",
        "smooth",
        "energetic"
    };

    public static readonly IReadOnlySet<string> AllowedSectionWidths = new HashSet<string>(StringComparer.Ordinal)
    {
        "full",
        "boxed",
        "narrow"
    };

    public static readonly IReadOnlySet<string> AllowedSectionPaddingY = new HashSet<string>(StringComparer.Ordinal)
    {
        "none",
        "sm",
        "md",
        "lg",
        "xl"
    };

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
        "4:3",
        "2:3"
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

    public const string SafeFragmentPattern = "^#[a-zA-Z][a-zA-Z0-9_-]{0,63}$";
    public const int MaxIconIdLength = 80;

    [GeneratedRegex(ThemeHexColorPattern, RegexOptions.CultureInvariant)]
    public static partial Regex ThemeHexColorRegex();

    [GeneratedRegex(SafeFontFamilyPattern, RegexOptions.CultureInvariant)]
    public static partial Regex SafeFontFamilyRegex();

    [GeneratedRegex(AttributeKeyPattern, RegexOptions.CultureInvariant)]
    public static partial Regex AttributeKeyRegex();

    [GeneratedRegex(HexColorPattern, RegexOptions.CultureInvariant)]
    public static partial Regex HexColorRegex();

    [GeneratedRegex(HtmlTagPattern, RegexOptions.CultureInvariant)]
    public static partial Regex HtmlTagRegex();

    [GeneratedRegex(SafeFragmentPattern, RegexOptions.CultureInvariant)]
    public static partial Regex SafeFragmentRegex();

    [GeneratedRegex("^[a-z0-9-]+:[a-z0-9-]+$", RegexOptions.CultureInvariant)]
    public static partial Regex IconIdRegex();

    [GeneratedRegex("^[a-z0-9_-]{1,48}$", RegexOptions.CultureInvariant)]
    public static partial Regex DividerIdRegex();

    public static bool IsBuiltInTarget(string? target) =>
        string.Equals(target, BuiltInPriceTarget, StringComparison.Ordinal) ||
        string.Equals(target, BuiltInCategoryTarget, StringComparison.Ordinal);

    public static bool IsAllowedHeroVariantStyle(string? variantStyle) =>
        string.IsNullOrWhiteSpace(variantStyle) || AllowedHeroVariantStyles.Contains(variantStyle);

    public static bool IsAllowedCategoryVariantStyle(string? variantStyle) =>
        string.IsNullOrWhiteSpace(variantStyle) || AllowedCategoryVariantStyles.Contains(variantStyle);

    public static bool IsAllowedFooterLayoutVariant(string? layoutVariant) =>
        string.IsNullOrWhiteSpace(layoutVariant) || AllowedFooterLayoutVariants.Contains(layoutVariant);

    public static bool IsAllowedFilterLayoutVariant(string? variant) =>
        string.IsNullOrWhiteSpace(variant) || AllowedFilterLayoutVariants.Contains(variant);

    public static bool IsAllowedPdpLayoutVariant(string? variant) =>
        string.IsNullOrWhiteSpace(variant) || AllowedPdpLayoutVariants.Contains(variant);

    public static bool IsAllowedProductCardArchitecture(string? architecture) =>
        string.IsNullOrWhiteSpace(architecture) || AllowedProductCardArchitectures.Contains(architecture);
}
