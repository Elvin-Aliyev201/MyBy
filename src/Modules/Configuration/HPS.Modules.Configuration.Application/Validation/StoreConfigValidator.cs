using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Errors;
using HPS.Modules.Configuration.Domain.Models;

namespace HPS.Modules.Configuration.Application.Validation;

public sealed class StoreConfigValidator : IStoreConfigValidator
{
    public IReadOnlyList<Error> Validate(Guid tenantId, StoreConfigDocument document, IReadOnlyList<LayoutSlot> layoutSlots)
    {
        ArgumentNullException.ThrowIfNull(document);
        ArgumentNullException.ThrowIfNull(layoutSlots);

        var errors = new List<Error>();

        ValidateSchemaVersion(document, errors);
        ValidateStoreId(tenantId, document, errors);
        ValidateModuleDependencies(document, errors);
        var attributesByKey = ValidateAttributes(document.Attributes ?? [], errors);
        ValidateFilters(document.Filters ?? [], attributesByKey, errors);
        ValidateSearchWidgets(document.Search ?? [], attributesByKey, errors);
        ValidateLayoutAndSlots(document, layoutSlots, errors);
        ValidateBanners(document.Banners ?? [], errors);
        ValidateNavigation(document.Navigation ?? [], errors);
        ValidateShippingMethods(document.ShippingMethods ?? [], errors);
        ValidateSupport(document.Support, errors);
        ValidateTheme(document.Theme, errors);
        ValidateSemanticLayout(document, errors);

        return errors;
    }

    private static void ValidateTheme(ThemeConfig? theme, List<Error> errors)
    {
        if (theme is null)
        {
            return;
        }

        ValidateThemeColors(theme.Colors ?? new ThemeColorsConfig(), errors);
        ValidateThemeTypography(theme.Typography, errors);
        ValidateThemeComponents(theme.Components, errors);
        ValidateThemeColorSchemes(theme.ColorSchemes, errors);
        ValidateThemeShape(theme.Shape, errors);
        ValidateThemeProductCard(theme.ProductCard, errors);
        ValidateThemeAtoms(theme.Atoms, errors);
        ValidateOptionalThemeEnum("density", theme.Density, StoreConfigValidationRules.AllowedThemeDensities, errors);
        ValidateOptionalThemeEnum("motionPreset", theme.MotionPreset, StoreConfigValidationRules.AllowedMotionPresets, errors);
    }

    private static void ValidateThemeColorSchemes(
        IReadOnlyList<ThemeColorSchemeConfig>? colorSchemes,
        List<Error> errors)
    {
        if (colorSchemes is null)
        {
            return;
        }

        if (colorSchemes.Count > StoreConfigValidationRules.ThemeMaxColorSchemes)
        {
            errors.Add(ConfigurationErrors.ThemeComponentStyleNotAllowed(
                "colorSchemes",
                $"Maximum {StoreConfigValidationRules.ThemeMaxColorSchemes} color schemes are allowed."));
            return;
        }

        for (var i = 0; i < colorSchemes.Count; i++)
        {
            var scheme = colorSchemes[i];
            var prefix = string.IsNullOrWhiteSpace(scheme.Id) ? $"colorSchemes[{i}]" : $"colorSchemes.{scheme.Id}";

            var hexTokens = new (string Name, string Value)[]
            {
                ($"{prefix}.background", scheme.Background),
                ($"{prefix}.surface", scheme.Surface),
                ($"{prefix}.textPrimary", scheme.TextPrimary),
                ($"{prefix}.textSecondary", scheme.TextSecondary),
                ($"{prefix}.primary", scheme.Primary),
                ($"{prefix}.onPrimary", scheme.OnPrimary),
                ($"{prefix}.border", scheme.Border)
            };

            foreach (var (name, value) in hexTokens)
            {
                if (!IsValidThemeHex(value))
                {
                    errors.Add(ConfigurationErrors.ThemeColorInvalid(name));
                }
            }

            if (!string.IsNullOrWhiteSpace(scheme.BackgroundGradient) &&
                (ContainsUnsafeHtml(scheme.BackgroundGradient) ||
                 scheme.BackgroundGradient.Contains("url(", StringComparison.OrdinalIgnoreCase) ||
                 scheme.BackgroundGradient.Contains(';', StringComparison.Ordinal)))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Theme color scheme '{prefix}' contains an unsafe backgroundGradient value."));
            }
        }
    }

    private static void ValidateThemeShape(ThemeShapeConfig? shape, List<Error> errors)
    {
        if (shape is null)
        {
            return;
        }

        ValidateOptionalThemeIntRange("shape.buttonRadiusPx", shape.ButtonRadiusPx, StoreConfigValidationRules.ThemeMinRadiusPx, StoreConfigValidationRules.ThemeMaxRadiusPx, errors);
        ValidateOptionalThemeIntRange("shape.cardRadiusPx", shape.CardRadiusPx, StoreConfigValidationRules.ThemeMinRadiusPx, StoreConfigValidationRules.ThemeMaxRadiusPx, errors);
        ValidateOptionalThemeIntRange("shape.inputRadiusPx", shape.InputRadiusPx, StoreConfigValidationRules.ThemeMinRadiusPx, StoreConfigValidationRules.ThemeMaxRadiusPx, errors);
        ValidateOptionalThemeIntRange("shape.badgeRadiusPx", shape.BadgeRadiusPx, StoreConfigValidationRules.ThemeMinRadiusPx, StoreConfigValidationRules.ThemeMaxRadiusPx, errors);
        ValidateOptionalThemeIntRange("shape.borderWidthPx", shape.BorderWidthPx, StoreConfigValidationRules.ThemeMinBorderWidthPx, StoreConfigValidationRules.ThemeMaxBorderWidthPx, errors);
        ValidateOptionalThemeEnum("shape.shadowPreset", shape.ShadowPreset, StoreConfigValidationRules.AllowedShadowPresets, errors);
    }

    private static void ValidateThemeProductCard(ThemeProductCardConfig? productCard, List<Error> errors)
    {
        if (productCard is null)
        {
            return;
        }

        if (!string.IsNullOrWhiteSpace(productCard.Architecture) &&
            !StoreConfigValidationRules.IsAllowedProductCardArchitecture(productCard.Architecture))
        {
            errors.Add(ConfigurationErrors.ThemeComponentStyleNotAllowed("productCard.architecture", productCard.Architecture));
        }

        ValidateOptionalThemeEnum("productCard.imageFit", productCard.ImageFit, StoreConfigValidationRules.AllowedProductCardImageFits, errors);
        ValidateOptionalThemeIntRange("productCard.imagePaddingPx", productCard.ImagePaddingPx, StoreConfigValidationRules.ProductCardMinImagePaddingPx, StoreConfigValidationRules.ProductCardMaxImagePaddingPx, errors);
        ValidateOptionalThemeEnum("productCard.hoverEffect", productCard.HoverEffect, StoreConfigValidationRules.AllowedProductCardHoverEffects, errors);
        ValidateOptionalThemeEnum("productCard.textAlign", productCard.TextAlign, StoreConfigValidationRules.AllowedProductCardTextAligns, errors);
        ValidateOptionalThemeIntRange("productCard.titleMaxLines", productCard.TitleMaxLines, StoreConfigValidationRules.ProductCardMinTitleMaxLines, StoreConfigValidationRules.ProductCardMaxTitleMaxLines, errors);
        ValidateOptionalThemeEnum("productCard.badgePosition", productCard.BadgePosition, StoreConfigValidationRules.AllowedProductCardBadgePositions, errors);
        ValidateOptionalThemeIntRange("productCard.desktopColumns", productCard.DesktopColumns, StoreConfigValidationRules.ProductCardMinDesktopColumns, StoreConfigValidationRules.ProductCardMaxDesktopColumns, errors);
        ValidateOptionalThemeIntRange("productCard.mobileColumns", productCard.MobileColumns, StoreConfigValidationRules.ProductCardMinMobileColumns, StoreConfigValidationRules.ProductCardMaxMobileColumns, errors);
        ValidateOptionalThemeIntRange("productCard.gridGapPx", productCard.GridGapPx, StoreConfigValidationRules.ProductCardMinGridGapPx, StoreConfigValidationRules.ProductCardMaxGridGapPx, errors);
        ValidateOptionalThemeIntRange("productCard.installmentMonths", productCard.InstallmentMonths, StoreConfigValidationRules.ProductCardMinInstallmentMonths, StoreConfigValidationRules.ProductCardMaxInstallmentMonths, errors);
    }

    private static void ValidateThemeAtoms(ThemeAtomsConfig? atoms, List<Error> errors)
    {
        if (atoms is null)
        {
            return;
        }

        ValidateOptionalThemeIntRange("atoms.dividerThicknessPx", atoms.DividerThicknessPx, StoreConfigValidationRules.AtomsMinDividerThicknessPx, StoreConfigValidationRules.AtomsMaxDividerThicknessPx, errors);
        ValidateOptionalThemeHexColor("atoms.dividerColor", atoms.DividerColor, errors);
        ValidateOptionalThemeHexColor("atoms.headerBorderColor", atoms.HeaderBorderColor, errors);
        ValidateOptionalThemeHexColor("atoms.footerBorderColor", atoms.FooterBorderColor, errors);
        ValidateOptionalDividerId("theme", "atoms.dividerAssetId", atoms.DividerAssetId, errors);
        ValidateOptionalDividerId("theme", "atoms.headerDividerAssetId", atoms.HeaderDividerAssetId, errors);
        ValidateOptionalDividerId("theme", "atoms.footerDividerAssetId", atoms.FooterDividerAssetId, errors);
    }

    private static void ValidateOptionalThemeHexColor(string token, string? value, List<Error> errors)
    {
        if (!string.IsNullOrWhiteSpace(value) && !StoreConfigValidationRules.HexColorRegex().IsMatch(value))
        {
            errors.Add(ConfigurationErrors.ThemeComponentStyleNotAllowed(token, value));
        }
    }

    private static void ValidateOptionalDividerId(string zoneName, string fieldName, string? value, List<Error> errors)
    {
        if (!string.IsNullOrWhiteSpace(value) && !StoreConfigValidationRules.DividerIdRegex().IsMatch(value))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(zoneName, $"{fieldName} '{value}' is not a valid divider identifier."));
        }
    }

    private static bool IsSafeGradient(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return true;
        }

        if (value.Length > 300 || ContainsUnsafeHtml(value))
        {
            return false;
        }

        return !value.Contains("url(", StringComparison.OrdinalIgnoreCase) &&
               !value.Contains("javascript:", StringComparison.OrdinalIgnoreCase);
    }

    private static void ValidateOptionalThemeEnum(
        string token,
        string? value,
        IReadOnlySet<string> allowedValues,
        List<Error> errors)
    {
        if (value is not null && !allowedValues.Contains(value))
        {
            errors.Add(ConfigurationErrors.ThemeComponentStyleNotAllowed(token, value));
        }
    }

    private static void ValidateOptionalThemeIntRange(
        string token,
        int? value,
        int min,
        int max,
        List<Error> errors)
    {
        if (value is { } numericValue && (numericValue < min || numericValue > max))
        {
            errors.Add(ConfigurationErrors.ThemeComponentStyleNotAllowed(token, numericValue.ToString()));
        }
    }

    private static void ValidateOptionalThemeDecimalRange(
        string token,
        decimal? value,
        decimal min,
        decimal max,
        List<Error> errors)
    {
        if (value is { } numericValue && (numericValue < min || numericValue > max))
        {
            errors.Add(ConfigurationErrors.ThemeComponentStyleNotAllowed(token, numericValue.ToString()));
        }
    }

    private static void ValidateThemeColors(ThemeColorsConfig colors, List<Error> errors)
    {
        var tokens = new (string Name, string Value)[]
        {
            ("background", colors.Background),
            ("surface", colors.Surface),
            ("primary", colors.Primary),
            ("onPrimary", colors.OnPrimary),
            ("accent", colors.Accent),
            ("textPrimary", colors.TextPrimary),
            ("textSecondary", colors.TextSecondary),
            ("border", colors.Border)
        };

        foreach (var (name, value) in tokens)
        {
            if (!IsValidThemeHex(value))
            {
                errors.Add(ConfigurationErrors.ThemeColorInvalid(name));
            }
        }

        ValidateContrastPair("onPrimary", colors.OnPrimary, "primary", colors.Primary, errors);
        ValidateContrastPair("textPrimary", colors.TextPrimary, "background", colors.Background, errors);
        ValidateContrastPair("textPrimary", colors.TextPrimary, "surface", colors.Surface, errors);
    }

    private static bool IsValidThemeHex(string? value) =>
        !string.IsNullOrEmpty(value) && StoreConfigValidationRules.ThemeHexColorRegex().IsMatch(value);

    private static void ValidateContrastPair(
        string foregroundName,
        string foreground,
        string backgroundName,
        string background,
        List<Error> errors)
    {
        if (!IsValidThemeHex(foreground) || !IsValidThemeHex(background))
        {
            return;
        }

        var ratio = ComputeContrastRatio(foreground, background);
        if (ratio < StoreConfigValidationRules.MinimumThemeContrastRatio)
        {
            errors.Add(ConfigurationErrors.ThemeContrastInsufficient(foregroundName, backgroundName, ratio));
        }
    }

    private static double ComputeContrastRatio(string firstHex, string secondHex)
    {
        var first = ComputeRelativeLuminance(firstHex);
        var second = ComputeRelativeLuminance(secondHex);
        var lighter = Math.Max(first, second);
        var darker = Math.Min(first, second);
        return (lighter + 0.05) / (darker + 0.05);
    }

    private static double ComputeRelativeLuminance(string hex)
    {
        var red = LinearizeChannel(Convert.ToInt32(hex.Substring(1, 2), 16));
        var green = LinearizeChannel(Convert.ToInt32(hex.Substring(3, 2), 16));
        var blue = LinearizeChannel(Convert.ToInt32(hex.Substring(5, 2), 16));
        return (0.2126 * red) + (0.7152 * green) + (0.0722 * blue);
    }

    private static double LinearizeChannel(int channel)
    {
        var normalized = channel / 255.0;
        return normalized <= 0.03928
            ? normalized / 12.92
            : Math.Pow((normalized + 0.055) / 1.055, 2.4);
    }

    private static void ValidateThemeTypography(ThemeTypographyConfig? typography, List<Error> errors)
    {
        if (typography is null)
        {
            return;
        }

        ValidateThemeFont("headingFont", typography.HeadingFont, errors);
        ValidateThemeFont("bodyFont", typography.BodyFont, errors);
        ValidateThemeFont("monoFont", typography.MonoFont, errors);

        if (typography.LabelFont is not null)
        {
            ValidateThemeFont("labelFont", typography.LabelFont, errors);
        }

        ValidateOptionalThemeIntRange("typography.baseSizePx", typography.BaseSizePx, StoreConfigValidationRules.ThemeMinBaseSizePx, StoreConfigValidationRules.ThemeMaxBaseSizePx, errors);
        ValidateOptionalThemeDecimalRange("typography.scaleRatio", typography.ScaleRatio, StoreConfigValidationRules.ThemeMinScaleRatio, StoreConfigValidationRules.ThemeMaxScaleRatio, errors);
        ValidateOptionalThemeIntRange("typography.headingWeight", typography.HeadingWeight, StoreConfigValidationRules.ThemeMinFontWeight, StoreConfigValidationRules.ThemeMaxFontWeight, errors);
        ValidateOptionalThemeIntRange("typography.bodyWeight", typography.BodyWeight, StoreConfigValidationRules.ThemeMinFontWeight, StoreConfigValidationRules.ThemeMaxFontWeight, errors);
        ValidateOptionalThemeIntRange("typography.labelWeight", typography.LabelWeight, StoreConfigValidationRules.ThemeMinFontWeight, StoreConfigValidationRules.ThemeMaxFontWeight, errors);
        ValidateOptionalThemeDecimalRange("typography.headingLetterSpacingEm", typography.HeadingLetterSpacingEm, StoreConfigValidationRules.ThemeMinLetterSpacingEm, StoreConfigValidationRules.ThemeMaxLetterSpacingEm, errors);
        ValidateOptionalThemeDecimalRange("typography.labelLetterSpacingEm", typography.LabelLetterSpacingEm, StoreConfigValidationRules.ThemeMinLetterSpacingEm, StoreConfigValidationRules.ThemeMaxLetterSpacingEm, errors);
        ValidateOptionalThemeEnum("typography.headingTextTransform", typography.HeadingTextTransform, StoreConfigValidationRules.AllowedTextTransforms, errors);
        ValidateOptionalThemeEnum("typography.labelTextTransform", typography.LabelTextTransform, StoreConfigValidationRules.AllowedTextTransforms, errors);
    }

    private static void ValidateThemeFont(string token, string value, List<Error> errors)
    {
        if (string.IsNullOrEmpty(value) || !StoreConfigValidationRules.SafeFontFamilyRegex().IsMatch(value))
        {
            errors.Add(ConfigurationErrors.ThemeFontNotAllowed(token, value ?? string.Empty));
        }
    }

    private static void ValidateThemeComponents(ThemeComponentsConfig? components, List<Error> errors)
    {
        if (components is null)
        {
            return;
        }

        ValidateThemeComponent("cardStyle", components.CardStyle, StoreConfigValidationRules.AllowedCardStyles, errors);
        ValidateThemeComponent("cardRadius", components.CardRadius, StoreConfigValidationRules.AllowedCardRadii, errors);
        ValidateThemeComponent("cardImageRatio", components.CardImageRatio, StoreConfigValidationRules.AllowedCardImageRatios, errors);
        ValidateThemeComponent("buttonVariant", components.ButtonVariant, StoreConfigValidationRules.AllowedButtonVariants, errors);
        ValidateThemeComponent("badgeStyle", components.BadgeStyle, StoreConfigValidationRules.AllowedBadgeStyles, errors);
    }

    private static void ValidateThemeComponent(
        string token,
        string value,
        IReadOnlySet<string> allowedValues,
        List<Error> errors)
    {
        if (!allowedValues.Contains(value ?? string.Empty))
        {
            errors.Add(ConfigurationErrors.ThemeComponentStyleNotAllowed(token, value ?? string.Empty));
        }
    }

    private static void ValidateSchemaVersion(StoreConfigDocument document, List<Error> errors)
    {
        if (!StoreConfigValidationRules.SupportedSchemaVersions.Contains(document.SchemaVersion ?? string.Empty))
        {
            errors.Add(ConfigurationErrors.ValidationRule(
                StoreConfigValidationRules.ValSchema001Code,
                $"Unsupported schemaVersion '{document.SchemaVersion}'. Supported versions: {string.Join(", ", StoreConfigValidationRules.SupportedSchemaVersions)}."));
        }
    }

    private static void ValidateStoreId(Guid tenantId, StoreConfigDocument document, List<Error> errors)
    {
        if (document.StoreId != tenantId)
        {
            errors.Add(ConfigurationErrors.ValidationRule(
                StoreConfigValidationRules.ValSchema002Code,
                $"Configuration storeId '{document.StoreId}' does not match tenant '{tenantId}'."));
        }
    }

    private static void ValidateModuleDependencies(StoreConfigDocument document, List<Error> errors)
    {
        var modules = document.Modules;
        if (modules is null)
        {
            errors.Add(ConfigurationErrors.ValidationRule(
                StoreConfigValidationRules.ValSchema001Code,
                "Configuration 'modules' section is required and cannot be null."));
            return;
        }

        if (modules.Orders && (!modules.Cart || !modules.Products))
        {
            errors.Add(ConfigurationErrors.ModuleDependencyOrdersRequiresCartAndProducts());
        }

        if ((modules.Wishlist || modules.Compare || modules.Reviews || modules.Variants) && !modules.Products)
        {
            errors.Add(ConfigurationErrors.ModuleDependencyCommerceFeaturesRequireProducts());
        }

        if ((modules.Coupons || modules.Shipping) && (!modules.Cart || !modules.Orders))
        {
            errors.Add(ConfigurationErrors.ModuleDependencyCheckoutFeaturesRequireCartAndOrders());
        }

        if ((modules.Filters || modules.Search) && !modules.Products)
        {
            errors.Add(ConfigurationErrors.ValidationRule(
                ConfigurationErrors.ValMod001Code,
                "Filters and Search modules cannot be enabled unless Products module is enabled."));
        }

        var filtersTargetBuiltInCategory = !modules.Categories &&
            (document.Filters ?? []).Any(f =>
                f.Enabled &&
                (f.TargetAttributes ?? []).Any(a =>
                    string.Equals(a?.Trim(), StoreConfigValidationRules.BuiltInCategoryTarget, StringComparison.OrdinalIgnoreCase)));

        if (filtersTargetBuiltInCategory)
        {
            errors.Add(ConfigurationErrors.ValidationRule(
                ConfigurationErrors.ValMod001Code,
                "Categories module must be enabled when an active filter targets 'built_in:category'."));
        }

        var filtersTargetCustomAttributes = modules.Filters &&
            (document.Filters ?? []).Any(f => f.Enabled && (f.TargetAttributes ?? []).Any(t => !StoreConfigValidationRules.IsBuiltInTarget(t)));
        var searchTargetsCustomAttributes = modules.Search &&
            (document.Search ?? []).Any(s => s.Enabled && (s.TargetAttributes ?? []).Count > 0);

        if ((filtersTargetCustomAttributes || searchTargetsCustomAttributes) && !modules.Attributes)
        {
            errors.Add(ConfigurationErrors.ModuleDependencyAttributesRequired());
        }
    }

    private static Dictionary<string, AttributeDefinitionConfig> ValidateAttributes(
        IReadOnlyList<AttributeDefinitionConfig> attributes,
        List<Error> errors)
    {
        var attributesByKey = new Dictionary<string, AttributeDefinitionConfig>(StringComparer.OrdinalIgnoreCase);
        var seenKeys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var seenDisplayNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var attribute in attributes)
        {
            var rawKey = attribute.Key ?? string.Empty;
            var normalizedKey = rawKey.Trim();

            if (!StoreConfigValidationRules.AttributeKeyRegex().IsMatch(rawKey))
            {
                errors.Add(ConfigurationErrors.ValidationRule(
                    StoreConfigValidationRules.ValAttr004Code,
                    $"Attribute key '{rawKey}' must match pattern '{StoreConfigValidationRules.AttributeKeyPattern}'."));
            }

            if (!string.IsNullOrWhiteSpace(normalizedKey))
            {
                if (!seenKeys.Add(normalizedKey))
                {
                    errors.Add(ConfigurationErrors.DuplicateAttributeDefinition(normalizedKey));
                }
                else
                {
                    attributesByKey[normalizedKey] = attribute;
                }
            }

            var displayName = attribute.DisplayName?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(displayName) || displayName.Length > StoreConfigValidationRules.AttributeDisplayNameMaxLength)
            {
                errors.Add(ConfigurationErrors.ValidationRule(
                    StoreConfigValidationRules.ValAttr004Code,
                    $"Attribute '{rawKey}' must define a non-empty displayName up to {StoreConfigValidationRules.AttributeDisplayNameMaxLength} characters."));
            }
            else if (!seenDisplayNames.Add(displayName))
            {
                errors.Add(ConfigurationErrors.DuplicateAttributeDefinition(displayName));
            }

            ValidateAttributeTypeAndConstraints(attribute, errors);
        }

        return attributesByKey;
    }

    private static void ValidateAttributeTypeAndConstraints(AttributeDefinitionConfig attribute, List<Error> errors)
    {
        if (!StoreConfigValidationRules.SupportedDataTypes.Contains(attribute.DataType))
        {
            errors.Add(ConfigurationErrors.ValidationRule(
                StoreConfigValidationRules.ValAttr004Code,
                $"Attribute '{attribute.Key}' has unsupported dataType '{attribute.DataType}'."));
            return;
        }

        if (attribute.DataType is StoreConfigValidationRules.DataTypeSelect or StoreConfigValidationRules.DataTypeMultiSelect)
        {
            var options = attribute.Options ?? [];
            var hasEmptyValue = options.Any(o => string.IsNullOrWhiteSpace(o.Value));
            var uniqueValueCount = options
                .Where(o => !string.IsNullOrWhiteSpace(o.Value))
                .Select(o => o.Value.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .Count();

            if (options.Count < 2 || hasEmptyValue || uniqueValueCount < options.Count)
            {
                errors.Add(ConfigurationErrors.AttributeMinimumOptionsRequired(attribute.Key));
            }

            return;
        }

        if (attribute.DataType == StoreConfigValidationRules.DataTypeRange)
        {
            if (attribute.RangeBounds is null ||
                attribute.RangeBounds.Min >= attribute.RangeBounds.Max ||
                attribute.RangeBounds.Step <= 0)
            {
                errors.Add(ConfigurationErrors.AttributeInvalidRangeBounds(attribute.Key));
            }
        }
    }

    private static void ValidateFilters(
        IReadOnlyList<FilterWidgetConfig> filters,
        Dictionary<string, AttributeDefinitionConfig> attributesByKey,
        List<Error> errors)
    {
        foreach (var filter in filters)
        {
            var filterId = string.IsNullOrWhiteSpace(filter.Id)
                ? StoreConfigValidationRules.UnknownWidgetId
                : filter.Id;
            var targets = filter.TargetAttributes ?? [];

            if (targets.Count == 0)
            {
                errors.Add(ConfigurationErrors.ValidationRule(
                    ConfigurationErrors.ValFlt001Code,
                    $"Filter '{filterId}' must target at least one attribute."));
                continue;
            }

            foreach (var target in targets)
            {
                ValidateFilterTarget(filter, filterId, target, attributesByKey, errors);
            }
        }
    }

    private static void ValidateFilterTarget(
        FilterWidgetConfig filter,
        string filterId,
        string target,
        Dictionary<string, AttributeDefinitionConfig> attributesByKey,
        List<Error> errors)
    {
        if (string.Equals(target, StoreConfigValidationRules.BuiltInPriceTarget, StringComparison.Ordinal))
        {
            if (!string.Equals(filter.FilterType, StoreConfigValidationRules.FilterTypeRangeSlider, StringComparison.Ordinal))
            {
                errors.Add(ConfigurationErrors.FilterTypeIncompatibleWithDataType(
                    filterId,
                    filter.FilterType,
                    target,
                    StoreConfigValidationRules.DataTypeRange));
            }

            return;
        }

        if (string.Equals(target, StoreConfigValidationRules.BuiltInCategoryTarget, StringComparison.Ordinal))
        {
            if (!StoreConfigValidationRules.BuiltInCategoryAllowedFilterTypes.Contains(filter.FilterType))
            {
                errors.Add(ConfigurationErrors.FilterTypeIncompatibleWithDataType(
                    filterId,
                    filter.FilterType,
                    target,
                    StoreConfigValidationRules.BuiltInCategoryDataType));
            }

            return;
        }

        var normalizedTarget = target?.Trim() ?? string.Empty;
        if (!attributesByKey.TryGetValue(normalizedTarget, out var attribute))
        {
            errors.Add(ConfigurationErrors.FilterTargetAttributeNotFound(filterId, target ?? string.Empty));
            return;
        }

        if (!attribute.Filterable)
        {
            errors.Add(ConfigurationErrors.FilterTargetAttributeNotFilterable(filterId, attribute.Key));
        }

        if (StoreConfigValidationRules.FilterTypeCompatibilityByDataType.TryGetValue(attribute.DataType, out var allowedFilterTypes) &&
            !allowedFilterTypes.Contains(filter.FilterType))
        {
            errors.Add(ConfigurationErrors.FilterTypeIncompatibleWithDataType(
                filterId,
                filter.FilterType,
                attribute.Key,
                attribute.DataType));
        }

        if (string.Equals(filter.FilterType, StoreConfigValidationRules.FilterTypeColorSwatch, StringComparison.Ordinal) &&
            attribute.DataType is StoreConfigValidationRules.DataTypeSelect or StoreConfigValidationRules.DataTypeMultiSelect)
        {
            var options = attribute.Options ?? [];
            var missingOrInvalidHex = options.Count == 0 || options.Any(option =>
                option.Meta is null ||
                !option.Meta.TryGetValue(StoreConfigValidationRules.HexMetaKey, out var hex) ||
                string.IsNullOrWhiteSpace(hex) ||
                !StoreConfigValidationRules.HexColorRegex().IsMatch(hex));

            if (missingOrInvalidHex)
            {
                errors.Add(ConfigurationErrors.ColorSwatchMissingHexMetadata(filterId, attribute.Key));
            }
        }
    }

    private static void ValidateSearchWidgets(
        IReadOnlyList<SearchWidgetConfig> searchWidgets,
        Dictionary<string, AttributeDefinitionConfig> attributesByKey,
        List<Error> errors)
    {
        foreach (var search in searchWidgets)
        {
            var searchId = string.IsNullOrWhiteSpace(search.Id)
                ? StoreConfigValidationRules.UnknownWidgetId
                : search.Id;
            var builtInFields = search.BuiltInFields ?? [];
            var targetAttributes = search.TargetAttributes ?? [];

            if (builtInFields.Count + targetAttributes.Count < 1)
            {
                errors.Add(ConfigurationErrors.SearchTargetInvalid(
                    searchId,
                    "At least one built-in field or target attribute must be configured."));
            }

            foreach (var field in builtInFields)
            {
                if (!StoreConfigValidationRules.AllowedSearchBuiltInFields.Contains(field))
                {
                    errors.Add(ConfigurationErrors.SearchTargetInvalid(
                        searchId,
                        $"Built-in field '{field}' is not supported."));
                }
            }

            if (!StoreConfigValidationRules.AllowedSearchMatchStrategies.Contains(search.MatchStrategy))
            {
                errors.Add(ConfigurationErrors.SearchTargetInvalid(
                    searchId,
                    $"Match strategy '{search.MatchStrategy}' is not supported."));
            }

            if (search.MinChars < 1)
            {
                errors.Add(ConfigurationErrors.SearchTargetInvalid(
                    searchId,
                    "minChars must be at least 1."));
            }

            foreach (var target in targetAttributes)
            {
                var normalizedTarget = target?.Trim() ?? string.Empty;
                if (!attributesByKey.TryGetValue(normalizedTarget, out var attribute))
                {
                    errors.Add(ConfigurationErrors.SearchTargetInvalid(
                        searchId,
                        $"Target attribute '{target}' does not exist."));
                    continue;
                }

                if (!attribute.Searchable)
                {
                    errors.Add(ConfigurationErrors.SearchTargetInvalid(
                        searchId,
                        $"Target attribute '{attribute.Key}' has searchable=false."));
                }
            }
        }
    }

    private static void ValidateLayoutAndSlots(
        StoreConfigDocument document,
        IReadOnlyList<LayoutSlot> layoutSlots,
        List<Error> errors)
    {
        if (document.Layout is null)
        {
            errors.Add(ConfigurationErrors.ValidationRule(
                StoreConfigValidationRules.ValSchema001Code,
                "Configuration 'layout' section is required and cannot be null."));
            return;
        }

        var slotsByKey = layoutSlots.ToDictionary(s => s.SlotKey, StringComparer.OrdinalIgnoreCase);
        var activeSlots = new HashSet<string>(
            (document.Layout.ActiveSlots ?? []).Where(s => s is not null),
            StringComparer.OrdinalIgnoreCase);
        var widgets = CollectWidgetPlacements(document);

        ValidateWidgetSlotPlacement(widgets, slotsByKey, activeSlots, errors);
        ValidateSlotCapacities(widgets, layoutSlots, errors);
        ValidateWidgetConflicts(widgets, document.Filters ?? [], errors);
    }

    private static List<WidgetPlacement> CollectWidgetPlacements(StoreConfigDocument document)
    {
        var filters = document.Filters ?? [];
        var searchWidgets = document.Search ?? [];
        var placements = new List<WidgetPlacement>(filters.Count + searchWidgets.Count);

        foreach (var filter in filters)
        {
            placements.Add(new WidgetPlacement(
                filter.Id ?? string.Empty,
                filter.DisplayName ?? string.Empty,
                filter.PlacementSlot ?? string.Empty,
                filter.FilterType ?? string.Empty,
                filter.SortOrder,
                filter.Enabled));
        }

        foreach (var search in searchWidgets)
        {
            placements.Add(new WidgetPlacement(
                search.Id ?? string.Empty,
                search.DisplayName ?? string.Empty,
                search.PlacementSlot ?? string.Empty,
                StoreConfigValidationRules.SearchWidgetType,
                search.SortOrder,
                search.Enabled));
        }

        return placements;
    }

    private static void ValidateWidgetSlotPlacement(
        List<WidgetPlacement> widgets,
        Dictionary<string, LayoutSlot> slotsByKey,
        HashSet<string> activeSlots,
        List<Error> errors)
    {
        foreach (var widget in widgets)
        {
            var widgetId = string.IsNullOrWhiteSpace(widget.Id)
                ? StoreConfigValidationRules.UnknownWidgetId
                : widget.Id;
            var normalizedSlotKey = widget.PlacementSlot.Trim();

            if (!slotsByKey.TryGetValue(normalizedSlotKey, out var slot))
            {
                errors.Add(ConfigurationErrors.LayoutSlotNotAllowed(
                    widgetId,
                    widget.PlacementSlot,
                    "Placement slot does not exist in system registry."));
            }

            if (!activeSlots.Contains(normalizedSlotKey))
            {
                errors.Add(ConfigurationErrors.LayoutSlotNotAllowed(
                    widgetId,
                    widget.PlacementSlot,
                    "Placement slot is not enabled in layout.activeSlots."));
            }

            if (slot is not null)
            {
                var allowedTypes = slot.GetAllowedWidgetTypes();
                if (!allowedTypes.Contains(widget.WidgetType, StringComparer.OrdinalIgnoreCase))
                {
                    errors.Add(ConfigurationErrors.LayoutSlotNotAllowed(
                        widgetId,
                        slot.SlotKey,
                        $"Widget type '{widget.WidgetType}' is not allowed in slot '{slot.SlotKey}'."));
                }
            }
        }
    }

    private static void ValidateSlotCapacities(
        List<WidgetPlacement> widgets,
        IReadOnlyList<LayoutSlot> layoutSlots,
        List<Error> errors)
    {
        foreach (var slot in layoutSlots)
        {
            var activeCount = widgets.Count(w =>
                w.Enabled &&
                string.Equals(w.PlacementSlot.Trim(), slot.SlotKey, StringComparison.OrdinalIgnoreCase));

            if (activeCount > slot.MaxWidgets)
            {
                errors.Add(ConfigurationErrors.LayoutSlotCapacityExceeded(
                    slot.SlotKey,
                    slot.MaxWidgets,
                    activeCount));
            }

            if (string.Equals(slot.SlotKey, StoreConfigValidationRules.HeaderSlotKey, StringComparison.OrdinalIgnoreCase))
            {
                var activeDropdownCount = widgets.Count(w =>
                    w.Enabled &&
                    string.Equals(w.PlacementSlot.Trim(), slot.SlotKey, StringComparison.OrdinalIgnoreCase) &&
                    string.Equals(w.WidgetType.Trim(), StoreConfigValidationRules.FilterTypeDropdown, StringComparison.OrdinalIgnoreCase));

                if (activeDropdownCount > StoreConfigValidationRules.HeaderMaxActiveDropdownFilters)
                {
                    errors.Add(ConfigurationErrors.LayoutSlotWidgetConflict(
                        slot.SlotKey,
                        "Slot 'header' allows at most 1 active 'dropdown' filter."));
                }
            }
        }
    }

    private static void ValidateWidgetConflicts(
        List<WidgetPlacement> widgets,
        IReadOnlyList<FilterWidgetConfig> filters,
        List<Error> errors)
    {
        var seenWidgetIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var widget in widgets)
        {
            var widgetId = widget.Id.Trim();
            if (!string.IsNullOrWhiteSpace(widgetId) && !seenWidgetIds.Add(widgetId))
            {
                errors.Add(ConfigurationErrors.LayoutSlotWidgetConflict(
                    widget.PlacementSlot,
                    $"Duplicate widget id '{widgetId}'."));
            }
        }

        foreach (var slotGroup in widgets.GroupBy(w => w.PlacementSlot.Trim(), StringComparer.OrdinalIgnoreCase))
        {
            var seenDisplayNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var seenSortOrders = new HashSet<int>();

            foreach (var widget in slotGroup)
            {
                var displayName = widget.DisplayName.Trim();
                if (!string.IsNullOrWhiteSpace(displayName) && !seenDisplayNames.Add(displayName))
                {
                    errors.Add(ConfigurationErrors.LayoutSlotWidgetConflict(
                        slotGroup.Key,
                        $"Duplicate displayName '{displayName}' in slot '{slotGroup.Key}'."));
                }

                if (widget.Enabled && !seenSortOrders.Add(widget.SortOrder))
                {
                    errors.Add(ConfigurationErrors.LayoutSlotWidgetConflict(
                        slotGroup.Key,
                        $"Duplicate sortOrder '{widget.SortOrder}' for enabled widgets in slot '{slotGroup.Key}'."));
                }
            }
        }

        var seenFilterTargetPairs = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var filter in filters)
        {
            var targets = filter.TargetAttributes ?? [];
            if (targets.Count == 0)
            {
                continue;
            }

            var slotKey = (filter.PlacementSlot ?? string.Empty).Trim();
            var sortedTargets = targets
                .Select(t => (t ?? string.Empty).Trim())
                .OrderBy(t => t, StringComparer.OrdinalIgnoreCase)
                .ToArray();
            var compositeKey = $"{slotKey}::{string.Join('|', sortedTargets)}";

            if (!seenFilterTargetPairs.Add(compositeKey))
            {
                errors.Add(ConfigurationErrors.LayoutSlotWidgetConflict(
                    filter.PlacementSlot ?? string.Empty,
                    $"Duplicate targetAttributes [{string.Join(", ", sortedTargets)}] in slot '{filter.PlacementSlot}'."));
            }
        }
    }

    private static void ValidateBanners(
        IReadOnlyList<BannerWidgetConfig> banners,
        List<Error> errors)
    {
        var seenBannerIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var banner in banners)
        {
            var bannerId = banner.Id?.Trim() ?? string.Empty;
            var displayId = string.IsNullOrWhiteSpace(bannerId)
                ? StoreConfigValidationRules.UnknownWidgetId
                : bannerId;

            if (!string.IsNullOrWhiteSpace(bannerId) && !seenBannerIds.Add(bannerId))
            {
                errors.Add(ConfigurationErrors.LayoutSlotWidgetConflict(
                    banner.PlacementSlot ?? string.Empty,
                    $"Duplicate banner id '{bannerId}'."));
            }

            if (string.IsNullOrWhiteSpace(banner.Title))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Banner '{displayId}' must define a non-empty title."));
            }

            if (!string.IsNullOrWhiteSpace(banner.CtaUrl) && !IsSafeUrl(banner.CtaUrl))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Banner '{displayId}' has an unsafe ctaUrl '{banner.CtaUrl}'."));
            }

            if (!string.IsNullOrWhiteSpace(banner.ImageUrl) && !IsSafeUrl(banner.ImageUrl))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Banner '{displayId}' has an unsafe imageUrl '{banner.ImageUrl}'."));
            }
        }
    }

    private static void ValidateNavigation(
        IReadOnlyList<NavigationItemConfig> navigationItems,
        List<Error> errors)
    {
        foreach (var item in navigationItems)
        {
            var isUrlTarget = string.Equals(item.TargetType, StoreConfigValidationRules.NavigationTargetTypeUrl, StringComparison.OrdinalIgnoreCase) ||
                string.Equals(item.TargetType, StoreConfigValidationRules.NavigationTargetTypeExternal, StringComparison.OrdinalIgnoreCase);

            if (!isUrlTarget || string.IsNullOrWhiteSpace(item.TargetValue))
            {
                continue;
            }

            if (!IsSafeUrl(item.TargetValue))
            {
                var itemId = string.IsNullOrWhiteSpace(item.Id)
                    ? StoreConfigValidationRules.UnknownWidgetId
                    : item.Id.Trim();

                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Navigation item '{itemId}' has an unsafe targetValue '{item.TargetValue}'."));
            }
        }
    }

    private static void ValidateShippingMethods(
        IReadOnlyList<ShippingMethodConfig> shippingMethods,
        List<Error> errors)
    {
        var seenMethodIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var method in shippingMethods)
        {
            var methodId = method.Id?.Trim() ?? string.Empty;
            var displayId = string.IsNullOrWhiteSpace(methodId)
                ? StoreConfigValidationRules.UnknownWidgetId
                : methodId;

            if (!string.IsNullOrWhiteSpace(methodId) && !seenMethodIds.Add(methodId))
            {
                errors.Add(ConfigurationErrors.LayoutSlotWidgetConflict(
                    StoreConfigValidationRules.ShippingMethodsSectionKey,
                    $"Duplicate shipping method id '{methodId}'."));
            }

            if (string.IsNullOrWhiteSpace(method.Name))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Shipping method '{displayId}' must define a non-empty name."));
            }

            if (method.Price < 0 || decimal.Round(method.Price, 2) != method.Price)
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Shipping method '{displayId}' price must be non-negative with at most 2 decimal places."));
            }

            if (method.FreeOverAmount is < 0 ||
                (method.FreeOverAmount.HasValue && decimal.Round(method.FreeOverAmount.Value, 2) != method.FreeOverAmount.Value))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Shipping method '{displayId}' freeOverAmount must be non-negative with at most 2 decimal places."));
            }

            if (method.CutOffHour is < 0 or > 23)
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Shipping method '{displayId}' cutOffHour must be between 0 and 23."));
            }

            if (ContainsUnsafeHtml(method.Zone))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Shipping method '{displayId}' zone contains unsafe HTML or script content."));
            }

            if (ContainsUnsafeHtml(method.PickupAddress))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Shipping method '{displayId}' pickupAddress contains unsafe HTML or script content."));
            }
        }
    }

    private static void ValidateSupport(
        SupportConfig? support,
        List<Error> errors)
    {
        if (support is null)
        {
            return;
        }

        if (ContainsUnsafeHtml(support.WhatsAppPhone) ||
            ContainsUnsafeHtml(support.SupportPhone) ||
            ContainsUnsafeHtml(support.SupportEmail) ||
            ContainsUnsafeHtml(support.WorkingHours))
        {
            errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                "Support configuration contains unsafe HTML or script content."));
        }

        foreach (var faq in support.Faqs ?? [])
        {
            var faqId = string.IsNullOrWhiteSpace(faq.Id)
                ? StoreConfigValidationRules.UnknownWidgetId
                : faq.Id.Trim();

            if (string.IsNullOrWhiteSpace(faq.Question) || string.IsNullOrWhiteSpace(faq.Answer))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Support FAQ '{faqId}' must define non-empty question and answer."));
            }

            if (ContainsUnsafeHtml(faq.Question) || ContainsUnsafeHtml(faq.Answer))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Support FAQ '{faqId}' contains unsafe HTML or script content."));
            }
        }
    }

    private static void ValidateSemanticLayout(StoreConfigDocument document, List<Error> errors)
    {
        var semanticLayout = document.SemanticLayout;
        if (semanticLayout is null)
        {
            return;
        }

        ValidateSemanticLayoutZones(semanticLayout, errors);

        var seenBlockIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        if (semanticLayout.Header is not null)
        {
            ValidateSemanticBlockList(
                "header.leftBlocks",
                semanticLayout.Header.LeftBlocks,
                StoreConfigValidationRules.AllowedHeaderBlockTypes,
                StoreConfigValidationRules.HeaderSubZoneMaxBlocks,
                seenBlockIds,
                errors);
            ValidateSemanticBlockList(
                "header.centerBlocks",
                semanticLayout.Header.CenterBlocks,
                StoreConfigValidationRules.AllowedHeaderBlockTypes,
                StoreConfigValidationRules.HeaderSubZoneMaxBlocks,
                seenBlockIds,
                errors);
            ValidateSemanticBlockList(
                "header.rightBlocks",
                semanticLayout.Header.RightBlocks,
                StoreConfigValidationRules.AllowedHeaderBlockTypes,
                StoreConfigValidationRules.HeaderSubZoneMaxBlocks,
                seenBlockIds,
                errors);
        }

        if (semanticLayout.Main is not null)
        {
            ValidateSemanticBlockList(
                "main.sections",
                semanticLayout.Main.Sections,
                StoreConfigValidationRules.AllowedMainBlockTypes,
                StoreConfigValidationRules.MainZoneMaxBlocks,
                seenBlockIds,
                errors);
        }

        if (semanticLayout.Pdp is not null)
        {
            ValidateSemanticBlockList(
                "pdp.blocks",
                semanticLayout.Pdp.Blocks,
                StoreConfigValidationRules.AllowedPdpBlockTypes,
                StoreConfigValidationRules.PdpZoneMaxBlocks,
                seenBlockIds,
                errors);
        }

        if (semanticLayout.Aside is not null)
        {
            ValidateSemanticBlockList(
                "aside.sidebarBlocks",
                semanticLayout.Aside.SidebarBlocks,
                StoreConfigValidationRules.AllowedSidebarBlockTypes,
                StoreConfigValidationRules.SidebarZoneMaxBlocks,
                seenBlockIds,
                errors);
            ValidateSemanticBlockList(
                "aside.cartDrawerBlocks",
                semanticLayout.Aside.CartDrawerBlocks,
                StoreConfigValidationRules.AllowedCartDrawerBlockTypes,
                StoreConfigValidationRules.CartDrawerZoneMaxBlocks,
                seenBlockIds,
                errors);
        }

        if (semanticLayout.Footer is not null)
        {
            ValidateSemanticBlockList(
                "footer.blocks",
                semanticLayout.Footer.Blocks,
                StoreConfigValidationRules.AllowedFooterBlockTypes,
                StoreConfigValidationRules.FooterZoneMaxBlocks,
                seenBlockIds,
                errors);
        }

        ValidateSemanticRequiredCoreBlocks(document, semanticLayout, errors);
    }

    private static void ValidateSemanticLayoutZones(SemanticLayoutConfig semanticLayout, List<Error> errors)
    {
        if (semanticLayout.Header is { } header)
        {
            if (!StoreConfigValidationRules.AllowedHeaderHeights.Contains(header.Height ?? string.Empty))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    "header",
                    $"height '{header.Height}' is not an allowed option."));
            }

            ValidateOptionalDimensionRange(
                "header",
                "heightPx",
                header.HeightPx,
                StoreConfigValidationRules.HeaderMinHeightPx,
                StoreConfigValidationRules.HeaderMaxHeightPx,
                errors);

            ValidateOptionalDimensionRange(
                "header",
                "maxWidthPx",
                header.MaxWidthPx,
                StoreConfigValidationRules.ZoneMinMaxWidthPx,
                StoreConfigValidationRules.ZoneMaxMaxWidthPx,
                errors);

            ValidateOptionalDimensionRange(
                "header",
                "paddingX",
                header.PaddingX,
                StoreConfigValidationRules.HeaderMinPaddingX,
                StoreConfigValidationRules.HeaderMaxPaddingX,
                errors);

            if (ContainsUnsafeHtml(header.AnnouncementText) || ContainsUnsafeHtml(header.AnnouncementCtaLabel))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    "Header announcement contains unsafe HTML or script content."));
            }

            if (!string.IsNullOrWhiteSpace(header.AnnouncementCtaUrl) && !IsSafeUrl(header.AnnouncementCtaUrl))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Header announcementCtaUrl '{header.AnnouncementCtaUrl}' is unsafe."));
            }

            if (ContainsUnsafeHtml(header.UtilityPhone) ||
                ContainsUnsafeHtml(header.UtilityLocation) ||
                ContainsUnsafeHtml(header.UtilityHours))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    "Header utility bar contains unsafe HTML or script content."));
            }

            if (header.UtilityLinks is not null)
            {
                foreach (var link in header.UtilityLinks)
                {
                    if (link is null)
                    {
                        continue;
                    }

                    if (ContainsUnsafeHtml(link.Label))
                    {
                        errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                            "Header utilityLinks label contains unsafe HTML or script content."));
                    }

                    if (!string.IsNullOrWhiteSpace(link.Url) && !IsSafeUrl(link.Url))
                    {
                        errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                            $"Header utilityLinks url '{link.Url}' is unsafe."));
                    }
                }
            }

            if (ContainsUnsafeHtml(header.MegaMenuPromoTitle) ||
                ContainsUnsafeHtml(header.MegaMenuPromoSubtitle) ||
                ContainsUnsafeHtml(header.MegaMenuPromoCtaLabel))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    "Header mega menu promo contains unsafe HTML or script content."));
            }

            if (!string.IsNullOrWhiteSpace(header.MegaMenuPromoCtaUrl) && !IsSafeUrl(header.MegaMenuPromoCtaUrl))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Header megaMenuPromoCtaUrl '{header.MegaMenuPromoCtaUrl}' is unsafe."));
            }

            if (!string.IsNullOrWhiteSpace(header.BackgroundImageUrl) && !IsSafeUrl(header.BackgroundImageUrl))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Header backgroundImageUrl '{header.BackgroundImageUrl}' is unsafe."));
            }

            if (!string.IsNullOrWhiteSpace(header.BackgroundVideoUrl) && !IsSafeUrl(header.BackgroundVideoUrl))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Header backgroundVideoUrl '{header.BackgroundVideoUrl}' is unsafe."));
            }

            if (header.LayoutVariant is not null && !StoreConfigValidationRules.AllowedHeaderLayoutVariants.Contains(header.LayoutVariant))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    "header",
                    $"layoutVariant '{header.LayoutVariant}' is not an allowed option."));
            }

            if (header.AnnouncementMessages is not null)
            {
                if (header.AnnouncementMessages.Count > StoreConfigValidationRules.HeaderMaxAnnouncementMessages)
                {
                    errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                        "header",
                        $"announcementMessages allows at most {StoreConfigValidationRules.HeaderMaxAnnouncementMessages} entries."));
                }

                foreach (var message in header.AnnouncementMessages)
                {
                    if (ContainsUnsafeHtml(message))
                    {
                        errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                            "Header announcementMessages contains unsafe HTML or script content."));
                        break;
                    }
                }
            }

            ValidateOptionalDimensionRange(
                "header",
                "announcementIntervalSec",
                header.AnnouncementIntervalSec,
                StoreConfigValidationRules.HeaderMinAnnouncementIntervalSec,
                StoreConfigValidationRules.HeaderMaxAnnouncementIntervalSec,
                errors);

            ValidateOptionalZoneHexColor("header", "backgroundColor", header.BackgroundColor, errors);
            ValidateOptionalZoneHexColor("header", "textColor", header.TextColor, errors);
            ValidateOptionalZoneHexColor("header", "accentColor", header.AccentColor, errors);
            ValidateOptionalZoneHexColor("header", "borderColor", header.BorderColor, errors);
            ValidateOptionalZoneHexColor("header", "dividerColor", header.DividerColor, errors);
            ValidateOptionalDividerId("header", "dividerBottom", header.DividerBottom, errors);
            ValidateOptionalDimensionRange(
                "header",
                "dividerHeightPx",
                header.DividerHeightPx,
                StoreConfigValidationRules.DividerMinHeightPx,
                StoreConfigValidationRules.DividerMaxHeightPx,
                errors);

            if (!IsSafeGradient(header.BackgroundGradient))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    "header",
                    "backgroundGradient must be 300 characters or fewer and must not contain unsafe HTML or url()."));
            }
        }

        if (semanticLayout.Main is { } main)
        {
            ValidateOptionalDimensionRange(
                "main",
                "maxWidthPx",
                main.MaxWidthPx,
                StoreConfigValidationRules.ZoneMinMaxWidthPx,
                StoreConfigValidationRules.ZoneMaxMaxWidthPx,
                errors);

            ValidateOptionalDimensionRange(
                "main",
                "sectionGapPx",
                main.SectionGapPx,
                StoreConfigValidationRules.MainMinSectionGapPx,
                StoreConfigValidationRules.MainMaxSectionGapPx,
                errors);

            ValidateOptionalDimensionRange(
                "main",
                "paddingY",
                main.PaddingY,
                StoreConfigValidationRules.MainMinPaddingY,
                StoreConfigValidationRules.MainMaxPaddingY,
                errors);
        }

        if (semanticLayout.Pdp is { } pdp)
        {
            if (!StoreConfigValidationRules.AllowedPdpGalleryLayouts.Contains(pdp.GalleryLayout ?? string.Empty))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    "pdp",
                    $"galleryLayout '{pdp.GalleryLayout}' is not an allowed option."));
            }

            if (!StoreConfigValidationRules.IsAllowedPdpLayoutVariant(pdp.LayoutVariant))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    "pdp",
                    $"layoutVariant '{pdp.LayoutVariant}' is not an allowed option."));
            }

            ValidateOptionalDimensionRange(
                "pdp",
                "maxWidthPx",
                pdp.MaxWidthPx,
                StoreConfigValidationRules.ZoneMinMaxWidthPx,
                StoreConfigValidationRules.ZoneMaxMaxWidthPx,
                errors);

            ValidateOptionalDimensionRange(
                "pdp",
                "galleryWidthPercent",
                pdp.GalleryWidthPercent,
                StoreConfigValidationRules.PdpMinGalleryWidthPercent,
                StoreConfigValidationRules.PdpMaxGalleryWidthPercent,
                errors);
        }

        if (semanticLayout.Aside is { } aside)
        {
            if (!StoreConfigValidationRules.AllowedSidebarPositions.Contains(aside.SidebarPosition ?? string.Empty))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    "aside",
                    $"sidebarPosition '{aside.SidebarPosition}' is not an allowed option."));
            }

            if (!StoreConfigValidationRules.IsAllowedFilterLayoutVariant(aside.FilterLayoutVariant))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    "aside",
                    $"filterLayoutVariant '{aside.FilterLayoutVariant}' is not an allowed option."));
            }

            ValidateOptionalDimensionRange(
                "aside",
                "sidebarWidthPx",
                aside.SidebarWidthPx,
                StoreConfigValidationRules.SidebarMinWidthPx,
                StoreConfigValidationRules.SidebarMaxWidthPx,
                errors);

            ValidateOptionalDimensionRange(
                "aside",
                "cartDrawerWidthPx",
                aside.CartDrawerWidthPx,
                StoreConfigValidationRules.CartDrawerMinWidthPx,
                StoreConfigValidationRules.CartDrawerMaxWidthPx,
                errors);
        }

        if (semanticLayout.Footer is { } footer)
        {
            if (!StoreConfigValidationRules.AllowedFooterTones.Contains(footer.Tone ?? string.Empty))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    "footer",
                    $"tone '{footer.Tone}' is not an allowed option."));
            }

            if (!StoreConfigValidationRules.IsAllowedFooterLayoutVariant(footer.LayoutVariant))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    "footer",
                    $"layoutVariant '{footer.LayoutVariant}' is not an allowed option."));
            }

            if (footer.ColumnsDesktop is < StoreConfigValidationRules.FooterMinColumnsDesktop or > StoreConfigValidationRules.FooterMaxColumnsDesktop)
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    "footer",
                    $"columnsDesktop must be between {StoreConfigValidationRules.FooterMinColumnsDesktop} and {StoreConfigValidationRules.FooterMaxColumnsDesktop}."));
            }

            ValidateOptionalDimensionRange(
                "footer",
                "maxWidthPx",
                footer.MaxWidthPx,
                StoreConfigValidationRules.ZoneMinMaxWidthPx,
                StoreConfigValidationRules.ZoneMaxMaxWidthPx,
                errors);

            ValidateOptionalDimensionRange(
                "footer",
                "paddingY",
                footer.PaddingY,
                StoreConfigValidationRules.FooterMinPaddingY,
                StoreConfigValidationRules.FooterMaxPaddingY,
                errors);

            if (ContainsUnsafeHtml(footer.CopyrightText))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    "Footer copyrightText contains unsafe HTML or script content."));
            }

            if (!string.IsNullOrWhiteSpace(footer.BackgroundImageUrl) && !IsSafeUrl(footer.BackgroundImageUrl))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Footer backgroundImageUrl '{footer.BackgroundImageUrl}' is unsafe."));
            }

            if (!string.IsNullOrWhiteSpace(footer.BackgroundVideoUrl) && !IsSafeUrl(footer.BackgroundVideoUrl))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Footer backgroundVideoUrl '{footer.BackgroundVideoUrl}' is unsafe."));
            }

            ValidateOptionalZoneHexColor("footer", "backgroundColor", footer.BackgroundColor, errors);
            ValidateOptionalZoneHexColor("footer", "textColor", footer.TextColor, errors);
            ValidateOptionalZoneHexColor("footer", "accentColor", footer.AccentColor, errors);
            ValidateOptionalZoneHexColor("footer", "borderColor", footer.BorderColor, errors);
            ValidateOptionalZoneHexColor("footer", "dividerColor", footer.DividerColor, errors);
            ValidateOptionalDividerId("footer", "dividerTop", footer.DividerTop, errors);
            ValidateOptionalDimensionRange(
                "footer",
                "dividerHeightPx",
                footer.DividerHeightPx,
                StoreConfigValidationRules.DividerMinHeightPx,
                StoreConfigValidationRules.DividerMaxHeightPx,
                errors);

            if (!IsSafeGradient(footer.BackgroundGradient))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    "footer",
                    "backgroundGradient must be 300 characters or fewer and must not contain unsafe HTML or url()."));
            }
        }
    }

    private static void ValidateOptionalZoneHexColor(
        string zoneName,
        string propertyName,
        string? value,
        List<Error> errors)
    {
        if (!string.IsNullOrWhiteSpace(value) && !StoreConfigValidationRules.HexColorRegex().IsMatch(value))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"{propertyName} '{value}' must be a valid hex color."));
        }
    }

    private static void ValidateOptionalDimensionRange(
        string zoneName,
        string propertyName,
        int? value,
        int min,
        int max,
        List<Error> errors)
    {
        if (value is { } numericValue && (numericValue < min || numericValue > max))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"{propertyName} must be between {min} and {max}."));
        }
    }

    private static void ValidateSemanticBlockList(
        string zoneName,
        IReadOnlyList<SemanticBlockConfig>? blocks,
        IReadOnlySet<string> allowedBlockTypes,
        int maxEnabledCapacity,
        HashSet<string> seenBlockIds,
        List<Error> errors)
    {
        if (blocks is null)
        {
            return;
        }

        var enabledCount = blocks.Count(b => b.Enabled);
        if (enabledCount > maxEnabledCapacity)
        {
            errors.Add(ConfigurationErrors.LayoutSlotCapacityExceeded(
                zoneName,
                maxEnabledCapacity,
                enabledCount));
        }

        foreach (var block in blocks)
        {
            var trimmedId = block.Id?.Trim() ?? string.Empty;
            var blockId = string.IsNullOrWhiteSpace(trimmedId)
                ? StoreConfigValidationRules.UnknownWidgetId
                : trimmedId;

            if (string.IsNullOrWhiteSpace(trimmedId))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    zoneName,
                    "Every semantic block must define a non-empty id."));
            }
            else if (!seenBlockIds.Add(trimmedId))
            {
                errors.Add(ConfigurationErrors.LayoutSlotWidgetConflict(
                    zoneName,
                    $"Duplicate semantic block id '{trimmedId}'."));
            }

            if (!allowedBlockTypes.Contains(block.Type ?? string.Empty))
            {
                errors.Add(ConfigurationErrors.LayoutSlotNotAllowed(
                    blockId,
                    zoneName,
                    $"Block type '{block.Type}' is not allowed in '{zoneName}'."));
            }

            if (block.ColumnsDesktop is < StoreConfigValidationRules.SemanticBlockMinColumns or > StoreConfigValidationRules.SemanticBlockMaxColumnsDesktop)
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    zoneName,
                    $"Block '{blockId}' columnsDesktop must be between {StoreConfigValidationRules.SemanticBlockMinColumns} and {StoreConfigValidationRules.SemanticBlockMaxColumnsDesktop}."));
            }

            if (block.ColumnsTablet is < StoreConfigValidationRules.SemanticBlockMinColumns or > StoreConfigValidationRules.SemanticBlockMaxColumnsCompact)
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    zoneName,
                    $"Block '{blockId}' columnsTablet must be between {StoreConfigValidationRules.SemanticBlockMinColumns} and {StoreConfigValidationRules.SemanticBlockMaxColumnsCompact}."));
            }

            if (block.ColumnsMobile is < StoreConfigValidationRules.SemanticBlockMinColumns or > StoreConfigValidationRules.SemanticBlockMaxColumnsCompact)
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    zoneName,
                    $"Block '{blockId}' columnsMobile must be between {StoreConfigValidationRules.SemanticBlockMinColumns} and {StoreConfigValidationRules.SemanticBlockMaxColumnsCompact}."));
            }

            if (block.ThresholdAmount is < 0)
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    zoneName,
                    $"Block '{blockId}' thresholdAmount cannot be negative."));
            }

            if (block.AutoplayIntervalMs is { } interval and not 0 &&
                (interval < StoreConfigValidationRules.HeroSliderMinAutoplayMs ||
                 interval > StoreConfigValidationRules.HeroSliderMaxAutoplayMs))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    zoneName,
                    $"Block '{blockId}' autoplayIntervalMs must be 0 or between {StoreConfigValidationRules.HeroSliderMinAutoplayMs} and {StoreConfigValidationRules.HeroSliderMaxAutoplayMs}."));
            }

            if (block.Slides is { Count: > StoreConfigValidationRules.HeroSliderMaxSlides })
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    zoneName,
                    $"Block '{blockId}' allows at most {StoreConfigValidationRules.HeroSliderMaxSlides} slides."));
            }

            if (string.Equals(block.Type, "hero_banner", StringComparison.Ordinal) &&
                !StoreConfigValidationRules.IsAllowedHeroVariantStyle(block.VariantStyle))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    zoneName,
                    $"Block '{blockId}' variantStyle '{block.VariantStyle}' is not an allowed option for hero_banner."));
            }

            if (string.Equals(block.Type, "category_bento", StringComparison.Ordinal) &&
                !StoreConfigValidationRules.IsAllowedCategoryVariantStyle(block.VariantStyle))
            {
                errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                    zoneName,
                    $"Block '{blockId}' variantStyle '{block.VariantStyle}' is not an allowed option for category_bento."));
            }

            ValidateSemanticBlockSecurity(zoneName, blockId, block, errors);
            ValidateSemanticSectionStyle(zoneName, blockId, block.SectionStyle, errors);
        }
    }

    private static void ValidateSemanticSectionStyle(
        string zoneName,
        string blockId,
        SemanticBlockStyleConfig? sectionStyle,
        List<Error> errors)
    {
        if (sectionStyle is null)
        {
            return;
        }

        if (sectionStyle.Width is not null && !StoreConfigValidationRules.AllowedSectionWidths.Contains(sectionStyle.Width))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"Block '{blockId}' sectionStyle.width '{sectionStyle.Width}' is not an allowed option."));
        }

        if (sectionStyle.PaddingY is not null && !StoreConfigValidationRules.AllowedSectionPaddingY.Contains(sectionStyle.PaddingY))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"Block '{blockId}' sectionStyle.paddingY '{sectionStyle.PaddingY}' is not an allowed option."));
        }

        if (sectionStyle.OverlayOpacity is { } opacity &&
            (opacity < StoreConfigValidationRules.SectionOverlayMinOpacity ||
             opacity > StoreConfigValidationRules.SectionOverlayMaxOpacity))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"Block '{blockId}' sectionStyle.overlayOpacity must be between {StoreConfigValidationRules.SectionOverlayMinOpacity} and {StoreConfigValidationRules.SectionOverlayMaxOpacity}."));
        }

        if (ContainsUnsafeHtml(sectionStyle.ColorSchemeId))
        {
            errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                $"Semantic block '{blockId}' in '{zoneName}' contains unsafe sectionStyle.colorSchemeId."));
        }

        if (!string.IsNullOrWhiteSpace(sectionStyle.BackgroundImageUrl) && !IsSafeUrl(sectionStyle.BackgroundImageUrl))
        {
            errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                $"Semantic block '{blockId}' in '{zoneName}' has an unsafe sectionStyle.backgroundImageUrl '{sectionStyle.BackgroundImageUrl}'."));
        }

        if (!string.IsNullOrWhiteSpace(sectionStyle.BackgroundVideoUrl) && !IsSafeUrl(sectionStyle.BackgroundVideoUrl))
        {
            errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                $"Semantic block '{blockId}' in '{zoneName}' has an unsafe sectionStyle.backgroundVideoUrl '{sectionStyle.BackgroundVideoUrl}'."));
        }

        ValidateOptionalSectionHexColor(zoneName, blockId, "backgroundColor", sectionStyle.BackgroundColor, errors);
        ValidateOptionalSectionHexColor(zoneName, blockId, "surfaceColor", sectionStyle.SurfaceColor, errors);
        ValidateOptionalSectionHexColor(zoneName, blockId, "textColor", sectionStyle.TextColor, errors);
        ValidateOptionalSectionHexColor(zoneName, blockId, "accentColor", sectionStyle.AccentColor, errors);
        ValidateOptionalSectionHexColor(zoneName, blockId, "borderColor", sectionStyle.BorderColor, errors);
        ValidateOptionalSectionHexColor(zoneName, blockId, "dividerTopColor", sectionStyle.DividerTopColor, errors);
        ValidateOptionalSectionHexColor(zoneName, blockId, "dividerBottomColor", sectionStyle.DividerBottomColor, errors);

        if (!IsSafeGradient(sectionStyle.BackgroundGradient))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"Block '{blockId}' sectionStyle.backgroundGradient must be 300 characters or fewer and must not contain unsafe HTML or url()."));
        }

        ValidateOptionalDividerId(zoneName, $"Block '{blockId}' sectionStyle.dividerTop", sectionStyle.DividerTop, errors);
        ValidateOptionalDividerId(zoneName, $"Block '{blockId}' sectionStyle.dividerBottom", sectionStyle.DividerBottom, errors);

        ValidateOptionalDimensionRange(
            zoneName,
            $"Block '{blockId}' sectionStyle.paddingYCustomPx",
            sectionStyle.PaddingYCustomPx,
            StoreConfigValidationRules.SectionMinPaddingYCustomPx,
            StoreConfigValidationRules.SectionMaxPaddingYCustomPx,
            errors);

        ValidateOptionalDimensionRange(
            zoneName,
            $"Block '{blockId}' sectionStyle.borderWidthPx",
            sectionStyle.BorderWidthPx,
            StoreConfigValidationRules.SectionMinBorderWidthPx,
            StoreConfigValidationRules.SectionMaxBorderWidthPx,
            errors);

        ValidateOptionalDimensionRange(
            zoneName,
            $"Block '{blockId}' sectionStyle.borderRadiusPx",
            sectionStyle.BorderRadiusPx,
            StoreConfigValidationRules.SectionMinBorderRadiusPx,
            StoreConfigValidationRules.SectionMaxBorderRadiusPx,
            errors);

        ValidateOptionalDimensionRange(
            zoneName,
            $"Block '{blockId}' sectionStyle.dividerHeightPx",
            sectionStyle.DividerHeightPx,
            StoreConfigValidationRules.DividerMinHeightPx,
            StoreConfigValidationRules.DividerMaxHeightPx,
            errors);

        ValidateOptionalDimensionRange(
            zoneName,
            $"Block '{blockId}' sectionStyle.dividerStrokeWidth",
            sectionStyle.DividerStrokeWidth,
            StoreConfigValidationRules.DividerMinStrokeWidth,
            StoreConfigValidationRules.DividerMaxStrokeWidth,
            errors);

        if (!string.IsNullOrWhiteSpace(sectionStyle.BorderStyle) &&
            !StoreConfigValidationRules.AllowedBorderStyles.Contains(sectionStyle.BorderStyle))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"Block '{blockId}' sectionStyle.borderStyle '{sectionStyle.BorderStyle}' is not an allowed option."));
        }

        if (!string.IsNullOrWhiteSpace(sectionStyle.ShadowPreset) &&
            !StoreConfigValidationRules.AllowedShadowPresets.Contains(sectionStyle.ShadowPreset))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"Block '{blockId}' sectionStyle.shadowPreset '{sectionStyle.ShadowPreset}' is not an allowed option."));
        }

        if (!string.IsNullOrWhiteSpace(sectionStyle.HeadingFont) &&
            (ContainsUnsafeHtml(sectionStyle.HeadingFont) || !StoreConfigValidationRules.SafeFontFamilyRegex().IsMatch(sectionStyle.HeadingFont)))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"Block '{blockId}' sectionStyle.headingFont '{sectionStyle.HeadingFont}' is not a valid font family."));
        }

        if (!string.IsNullOrWhiteSpace(sectionStyle.BodyFont) &&
            (ContainsUnsafeHtml(sectionStyle.BodyFont) || !StoreConfigValidationRules.SafeFontFamilyRegex().IsMatch(sectionStyle.BodyFont)))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"Block '{blockId}' sectionStyle.bodyFont '{sectionStyle.BodyFont}' is not a valid font family."));
        }
    }

    private static void ValidateOptionalSectionHexColor(
        string zoneName,
        string blockId,
        string propertyName,
        string? value,
        List<Error> errors)
    {
        if (!string.IsNullOrWhiteSpace(value) && !StoreConfigValidationRules.HexColorRegex().IsMatch(value))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"Block '{blockId}' sectionStyle.{propertyName} '{value}' must be a valid hex color."));
        }
    }

    private static void ValidateSemanticBlockSecurity(
        string zoneName,
        string blockId,
        SemanticBlockConfig block,
        List<Error> errors)
    {
        if (ContainsUnsafeHtml(block.Title) ||
            ContainsUnsafeHtml(block.Subtitle) ||
            ContainsUnsafeHtml(block.BadgeText) ||
            ContainsUnsafeHtml(block.BodyText) ||
            ContainsUnsafeHtml(block.CtaLabel) ||
            ContainsUnsafeHtml(block.VariantStyle))
        {
            errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                $"Semantic block '{blockId}' in '{zoneName}' contains unsafe HTML or script content."));
        }

        if (!string.IsNullOrWhiteSpace(block.ImageUrl) && !IsSafeUrl(block.ImageUrl))
        {
            errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                $"Semantic block '{blockId}' in '{zoneName}' has an unsafe imageUrl '{block.ImageUrl}'."));
        }

        if (!string.IsNullOrWhiteSpace(block.VideoUrl) && !IsSafeUrl(block.VideoUrl))
        {
            errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                $"Semantic block '{blockId}' in '{zoneName}' has an unsafe videoUrl '{block.VideoUrl}'."));
        }

        if (!string.IsNullOrWhiteSpace(block.IconId))
        {
            var trimmedIconId = block.IconId.Trim();
            if (trimmedIconId.Length > StoreConfigValidationRules.MaxIconIdLength ||
                !StoreConfigValidationRules.IconIdRegex().IsMatch(trimmedIconId))
            {
                errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                    $"Semantic block '{blockId}' in '{zoneName}' has an invalid iconId '{block.IconId}'."));
            }
        }

        if (!string.IsNullOrWhiteSpace(block.LottieUrl) && !IsSafeUrl(block.LottieUrl))
        {
            errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                $"Semantic block '{blockId}' in '{zoneName}' has an unsafe lottieUrl '{block.LottieUrl}'."));
        }

        if (!string.IsNullOrWhiteSpace(block.CtaUrl) && !IsSafeUrl(block.CtaUrl))
        {
            errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                $"Semantic block '{blockId}' in '{zoneName}' has an unsafe ctaUrl '{block.CtaUrl}'."));
        }

        if (block.Slides is not null)
        {
            foreach (var slide in block.Slides)
            {
                if (ContainsUnsafeHtml(slide.BadgeText) ||
                    ContainsUnsafeHtml(slide.Title) ||
                    ContainsUnsafeHtml(slide.Subtitle) ||
                    ContainsUnsafeHtml(slide.CtaLabel))
                {
                    errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                        $"Slide '{slide.Id}' in semantic block '{blockId}' contains unsafe HTML or script content."));
                }

                if (!string.IsNullOrWhiteSpace(slide.ImageUrl) && !IsSafeUrl(slide.ImageUrl))
                {
                    errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                        $"Slide '{slide.Id}' in semantic block '{blockId}' has an unsafe imageUrl '{slide.ImageUrl}'."));
                }

                if (!string.IsNullOrWhiteSpace(slide.CtaUrl) && !IsSafeUrl(slide.CtaUrl))
                {
                    errors.Add(ConfigurationErrors.UnsafeConfigurationValue(
                        $"Slide '{slide.Id}' in semantic block '{blockId}' has an unsafe ctaUrl '{slide.CtaUrl}'."));
                }
            }
        }
    }

    private static void ValidateSemanticRequiredCoreBlocks(
        StoreConfigDocument document,
        SemanticLayoutConfig semanticLayout,
        List<Error> errors)
    {
        if (semanticLayout.Header is { } header)
        {
            var headerBlocks = (header.LeftBlocks ?? [])
                .Concat(header.CenterBlocks ?? [])
                .Concat(header.RightBlocks ?? [])
                .ToList();

            if (headerBlocks.Count > 0)
            {
                RequireEnabledBlockType(headerBlocks, "header", StoreConfigValidationRules.SemanticBlockLogo, errors);
                RequireEnabledBlockType(headerBlocks, "header", StoreConfigValidationRules.SemanticBlockCartTrigger, errors);
            }
        }

        if (document.Modules?.Products == true && semanticLayout.Main?.Sections is { Count: > 0 } mainSections)
        {
            RequireEnabledBlockType(mainSections, "main.sections", StoreConfigValidationRules.SemanticBlockCatalogExplorer, errors);
        }

        if (semanticLayout.Pdp?.Blocks is { Count: > 0 } pdpBlocks)
        {
            RequireEnabledBlockType(pdpBlocks, "pdp.blocks", StoreConfigValidationRules.SemanticBlockProductSummary, errors);
            RequireEnabledBlockType(pdpBlocks, "pdp.blocks", StoreConfigValidationRules.SemanticBlockBuyActions, errors);
        }

        if (semanticLayout.Aside?.CartDrawerBlocks is { Count: > 0 } cartDrawerBlocks)
        {
            RequireEnabledBlockType(cartDrawerBlocks, "aside.cartDrawerBlocks", StoreConfigValidationRules.SemanticBlockCartItemsList, errors);
            RequireEnabledBlockType(cartDrawerBlocks, "aside.cartDrawerBlocks", StoreConfigValidationRules.SemanticBlockCartSummaryFooter, errors);
        }
    }

    private static void RequireEnabledBlockType(
        IReadOnlyList<SemanticBlockConfig> blocks,
        string zoneName,
        string requiredType,
        List<Error> errors)
    {
        if (!blocks.Any(b => b.Enabled && string.Equals(b.Type, requiredType, StringComparison.Ordinal)))
        {
            errors.Add(ConfigurationErrors.SemanticLayoutInvalid(
                zoneName,
                $"At least one enabled '{requiredType}' block is required."));
        }
    }

    private static bool IsSafeUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return false;
        }

        var trimmed = url.Trim();
        if (StoreConfigValidationRules.SafeFragmentRegex().IsMatch(trimmed))
        {
            return true;
        }

        if (trimmed.StartsWith('/'))
        {
            return !trimmed.StartsWith("//", StringComparison.Ordinal) &&
                   !trimmed.StartsWith("/\\", StringComparison.Ordinal);
        }

        return Uri.TryCreate(trimmed, UriKind.Absolute, out var uri) &&
               (uri.Scheme is "http" or "https");
    }

    private static bool ContainsUnsafeHtml(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return false;
        }

        return value.Contains(StoreConfigValidationRules.UnsafeScriptFragment, StringComparison.OrdinalIgnoreCase) ||
               value.Contains(StoreConfigValidationRules.UnsafeJavascriptScheme, StringComparison.OrdinalIgnoreCase) ||
               StoreConfigValidationRules.HtmlTagRegex().IsMatch(value);
    }

    private readonly record struct WidgetPlacement(
        string Id,
        string DisplayName,
        string PlacementSlot,
        string WidgetType,
        int SortOrder,
        bool Enabled);
}
