using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Catalog.Domain.Errors;

public static class CatalogErrors
{
    public const string ValSafe001Code = "VAL-SAFE-001";

    public static readonly Error TenantNotFound = Error.NotFound(
        "Catalog.TenantNotFound",
        "The requested tenant was not found.");

    public static readonly Error TenantAccessDenied = Error.Forbidden(
        "Catalog.TenantAccessDenied",
        "You do not have permission to manage this tenant catalog.");

    public static readonly Error CategoryNotFound = Error.NotFound(
        "Catalog.CategoryNotFound",
        "The requested category was not found.");

    public static readonly Error CategorySlugAlreadyExists = Error.Conflict(
        "Catalog.CategorySlugAlreadyExists",
        "A category with this slug already exists in the store.");

    public static readonly Error CategoryParentNotFound = Error.NotFound(
        "Catalog.CategoryParentNotFound",
        "The specified parent category was not found.");

    public static readonly Error CategoryCycleDetected = Error.Validation(
        "Catalog.CategoryCycleDetected",
        "Category hierarchy cannot contain circular parent references.");

    public static readonly Error CategoryHasChildren = Error.Conflict(
        "Catalog.CategoryHasChildren",
        "Cannot delete a category that still has subcategories.");

    public static readonly Error CategoryHasProducts = Error.Conflict(
        "Catalog.CategoryHasProducts",
        "Cannot delete a category that still contains products.");

    public static readonly Error AttributeKeyAlreadyExists = Error.Conflict(
        "Catalog.AttributeKeyAlreadyExists",
        "An attribute definition with this key already exists in the store.");

    public static readonly Error AttributeNotFound = Error.NotFound(
        "Catalog.AttributeNotFound",
        "The requested attribute definition was not found.");

    public static readonly Error AttributeInUseCannotModifyType = Error.Validation(
        ValSafe001Code,
        "Cannot change data type of an attribute definition that is currently used by products.");

    public static readonly Error AttributeInUseCannotDelete = Error.Validation(
        ValSafe001Code,
        "Cannot delete an attribute definition that is currently used by products.");

    public static readonly Error AttributeOptionInUseCannotDelete = Error.Validation(
        ValSafe001Code,
        "Cannot remove an attribute option value that is currently assigned to products.");

    public static readonly Error AttributeRangeBoundsExcludeExistingValues = Error.Validation(
        ValSafe001Code,
        "Cannot narrow attribute range bounds so existing product values fall outside the range.");

    public static readonly Error ProductNotFound = Error.NotFound(
        "Catalog.ProductNotFound",
        "The requested product was not found.");

    public static readonly Error ProductSkuAlreadyExists = Error.Conflict(
        "Catalog.ProductSkuAlreadyExists",
        "A product with this SKU already exists in the store.");

    public static readonly Error ProductSlugAlreadyExists = Error.Conflict(
        "Catalog.ProductSlugAlreadyExists",
        "A product with this slug already exists in the store.");

    public static readonly Error VariantNotFound = Error.NotFound(
        "Catalog.VariantNotFound",
        "The requested product variant was not found.");

    public static readonly Error VariantSkuAlreadyExists = Error.Conflict(
        "Catalog.VariantSkuAlreadyExists",
        "A product variant with this SKU already exists in the store.");

    public static readonly Error BrandNotFound = Error.NotFound(
        "Catalog.BrandNotFound",
        "The requested brand was not found.");

    public static readonly Error BrandSlugAlreadyExists = Error.Conflict(
        "Catalog.BrandSlugAlreadyExists",
        "A brand with this slug already exists in the store.");

    public static readonly Error ReviewNotFound = Error.NotFound(
        "Catalog.ReviewNotFound",
        "The requested product review was not found.");

    public static readonly Error ReviewsModuleDisabled = Error.Forbidden(
        "Catalog.ReviewsModuleDisabled",
        "The reviews module is disabled for this store.");

    public static readonly Error ProductsModuleDisabled = Error.Forbidden(
        "Catalog.ProductsModuleDisabled",
        "The products module is disabled for this store.");

    public static readonly Error CategoriesModuleDisabled = Error.Forbidden(
        "Catalog.CategoriesModuleDisabled",
        "The categories module is disabled for this store.");

    public static readonly Error BrandsModuleDisabled = Error.Forbidden(
        "Catalog.BrandsModuleDisabled",
        "The brands module is disabled for this store.");

    public static readonly Error VariantsModuleDisabled = Error.Forbidden(
        "Catalog.VariantsModuleDisabled",
        "The variants module is disabled for this store.");

    public static Error UnknownAttributeKey(string key) =>
        Error.Validation(
            "Catalog.UnknownAttributeKey",
            $"Attribute key '{key}' is not defined for this store.");

    public static Error RequiredAttributeMissing(string key) =>
        Error.Validation(
            "Catalog.RequiredAttributeMissing",
            $"Required attribute '{key}' must be provided for this product.");

    public static Error InvalidAttributeValue(string key, string reason) =>
        Error.Validation(
            "Catalog.InvalidAttributeValue",
            $"Attribute '{key}' has an invalid value: {reason}");

    public static Error CsvInvalidFormat(string reason) =>
        Error.Validation(
            "Catalog.CsvInvalidFormat",
            reason);
}
