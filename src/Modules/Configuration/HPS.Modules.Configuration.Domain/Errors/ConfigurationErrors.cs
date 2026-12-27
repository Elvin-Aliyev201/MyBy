using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Configuration.Domain.Errors;

public static class ConfigurationErrors
{
    public const string ValMod001Code = "VAL-MOD-001";
    public const string ValMod002Code = "VAL-MOD-002";
    public const string ValAttr001Code = "VAL-ATTR-001";
    public const string ValAttr002Code = "VAL-ATTR-002";
    public const string ValAttr003Code = "VAL-ATTR-003";
    public const string ValFlt001Code = "VAL-FLT-001";
    public const string ValFlt002Code = "VAL-FLT-002";
    public const string ValFlt003Code = "VAL-FLT-003";
    public const string ValFlt004Code = "VAL-FLT-004";
    public const string ValSrc001Code = "VAL-SRC-001";
    public const string ValLay001Code = "VAL-LAY-001";
    public const string ValLay002Code = "VAL-LAY-002";
    public const string ValLay003Code = "VAL-LAY-003";
    public const string ValLay004Code = "VAL-LAY-004";
    public const string ValSafe001Code = "VAL-SAFE-001";
    public const string ValThm001Code = "VAL-THM-001";
    public const string ValThm002Code = "VAL-THM-002";
    public const string ValThm003Code = "VAL-THM-003";
    public const string ValThm004Code = "VAL-THM-004";

    public static Error ThemeContrastInsufficient(string foregroundToken, string backgroundToken, double ratio) =>
        Error.Validation(
            ValThm001Code,
            $"Theme colors '{foregroundToken}' and '{backgroundToken}' have WCAG contrast ratio {ratio:0.00}, which is below the required 4.5.");

    public static Error ThemeColorInvalid(string token) =>
        Error.Validation(
            ValThm002Code,
            $"Theme color token '{token}' is missing or is not a valid #RRGGBB hex color.");

    public static Error ThemeFontNotAllowed(string token, string value) =>
        Error.Validation(
            ValThm003Code,
            $"Theme font '{token}' value '{value}' is not in the allowed font whitelist.");

    public static Error ThemeComponentStyleNotAllowed(string token, string value) =>
        Error.Validation(
            ValThm004Code,
            $"Theme component '{token}' value '{value}' is not an allowed option.");

    public static readonly Error TenantSlugAlreadyExists = Error.Conflict(
        "Configuration.TenantSlugAlreadyExists",
        "A tenant with this slug already exists.");

    public static readonly Error TenantNotFound = Error.NotFound(
        "Configuration.TenantNotFound",
        "The requested tenant was not found.");

    public static readonly Error TenantAccessDenied = Error.Forbidden(
        "Configuration.TenantAccessDenied",
        "You do not have permission to manage this tenant.");

    public static readonly Error TenantMemberNotFound = Error.NotFound(
        "Configuration.TenantMemberNotFound",
        "The requested team member was not found.");

    public static readonly Error TenantMemberAlreadyExists = Error.Conflict(
        "Configuration.TenantMemberAlreadyExists",
        "This user is already a member of this store.");

    public static readonly Error TenantMemberTargetUserNotFound = Error.NotFound(
        "Configuration.TenantMemberTargetUserNotFound",
        "No platform user exists with the provided email address.");

    public static readonly Error TenantMemberTargetUserInactive = Error.Conflict(
        "Configuration.TenantMemberTargetUserInactive",
        "The target user account is inactive and cannot be added to a store team.");

    public static readonly Error TenantMemberCannotModifyOwner = Error.Validation(
        "Configuration.TenantMemberCannotModifyOwner",
        "The store owner already holds full access and cannot be modified as a staff member.");

    public static Error InvalidPermissionKey(string permission) => Error.Validation(
        "Configuration.InvalidPermissionKey",
        $"Permission key '{permission}' is not supported.");

    public static readonly Error ConfigVersionNotFound = Error.NotFound(
        "Configuration.ConfigVersionNotFound",
        "The requested configuration version was not found.");

    public static readonly Error ConfigVersionNotEditable = Error.Conflict(
        "Configuration.ConfigVersionNotEditable",
        "Only draft or validated configuration versions can be edited.");

    public static readonly Error ConfigVersionNotDeletable = Error.Conflict(
        "Configuration.ConfigVersionNotDeletable",
        "Only inactive draft configuration versions can be deleted.");

    public static readonly Error ConfigVersionNotValidated = Error.Validation(
        "Configuration.ConfigVersionNotValidated",
        "Configuration version must pass validation before it can be published.");

    public static readonly Error ConfigVersionNotArchived = Error.Conflict(
        "Configuration.ConfigVersionNotArchived",
        "Only archived configuration versions can be restored.");

    public static readonly Error ConfigPublishConflict = Error.Conflict(
        "Configuration.PublishConflict",
        "Another publish operation is already in progress or this version was modified concurrently.");

    public static readonly Error NoActiveConfigPublished = Error.NotFound(
        "Configuration.NoActiveConfigPublished",
        "No active published configuration exists for this tenant.");

    public static readonly Error InvalidConfigJson = Error.Validation(
        "Configuration.InvalidConfigJson",
        "The provided configuration JSON is invalid or malformed.");

    public static Error ValidationRule(string code, string description) =>
        Error.Validation(code, description);

    public static Error ModuleDependencyOrdersRequiresCartAndProducts() =>
        Error.Validation(
            ValMod001Code,
            "Orders module cannot be enabled unless Cart and Products modules are enabled.");

    public static Error ModuleDependencyCommerceFeaturesRequireProducts() =>
        Error.Validation(
            ValMod001Code,
            "Wishlist, Compare, Reviews, and Variants modules cannot be enabled unless Products module is enabled.");

    public static Error ModuleDependencyCheckoutFeaturesRequireCartAndOrders() =>
        Error.Validation(
            ValMod001Code,
            "Coupons and Shipping modules cannot be enabled unless Cart and Orders modules are enabled.");

    public static Error ModuleDependencyAttributesRequired() =>
        Error.Validation(
            ValMod002Code,
            "Attributes module must be enabled when Filters or Search target custom attributes.");

    public static Error AttributeMinimumOptionsRequired(string attributeKey) =>
        Error.Validation(
            ValAttr001Code,
            $"Attribute '{attributeKey}' must define at least 2 unique option values.");

    public static Error AttributeInvalidRangeBounds(string attributeKey) =>
        Error.Validation(
            ValAttr002Code,
            $"Attribute '{attributeKey}' must define rangeBounds with min < max and step > 0.");

    public static Error DuplicateAttributeDefinition(string value) =>
        Error.Validation(
            ValAttr003Code,
            $"Attribute definition '{value}' is duplicated within the store configuration.");

    public static Error FilterTargetAttributeNotFound(string filterId, string attributeKey) =>
        Error.Validation(
            ValFlt001Code,
            $"Filter '{filterId}' targets unknown attribute '{attributeKey}'.");

    public static Error FilterTargetAttributeNotFilterable(string filterId, string attributeKey) =>
        Error.Validation(
            ValFlt002Code,
            $"Filter '{filterId}' targets attribute '{attributeKey}' which has filterable=false.");

    public static Error FilterTypeIncompatibleWithDataType(string filterId, string filterType, string attributeKey, string dataType) =>
        Error.Validation(
            ValFlt003Code,
            $"Filter '{filterId}' with filterType '{filterType}' is incompatible with attribute '{attributeKey}' of dataType '{dataType}'.");

    public static Error ColorSwatchMissingHexMetadata(string filterId, string attributeKey) =>
        Error.Validation(
            ValFlt004Code,
            $"Filter '{filterId}' with filterType 'color_swatch' requires valid meta.hex on every option of '{attributeKey}'.");

    public static Error SearchTargetInvalid(string searchId, string detail) =>
        Error.Validation(
            ValSrc001Code,
            $"Search widget '{searchId}' is invalid: {detail}");

    public static Error LayoutSlotNotAllowed(string widgetId, string slotKey, string reason) =>
        Error.Validation(
            ValLay001Code,
            $"Widget '{widgetId}' cannot be placed in slot '{slotKey}': {reason}");

    public static Error LayoutSlotCapacityExceeded(string slotKey, int maxWidgets, int actualCount) =>
        Error.Validation(
            ValLay002Code,
            $"Slot '{slotKey}' allows at most {maxWidgets} active widgets, but {actualCount} were configured.");

    public static Error LayoutSlotWidgetConflict(string slotKey, string detail) =>
        Error.Validation(
            ValLay003Code,
            $"Slot '{slotKey}' has conflicting widget definitions: {detail}");

    public static Error SemanticLayoutInvalid(string zone, string detail) =>
        Error.Validation(
            ValLay004Code,
            $"Semantic layout zone '{zone}' is invalid: {detail}");

    public static Error UnsafeConfigurationValue(string detail) =>
        Error.Validation(
            ValSafe001Code,
            detail);
}
