using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Catalog.Application.Features.Common;

internal static class CatalogApplicationConstants
{
    public const string SlugPattern = "^[a-z0-9]+(?:-[a-z0-9]+)*$";
    public const string AttributeKeyPattern = "^[a-z][a-z0-9_]{1,48}$";
    public const string CurrencyPattern = "^[A-Z]{3}$";
    public const string SwatchHexPattern = "^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$";

    public const int SlugMaxLength = 128;
    public const int BrandNameMaxLength = 120;
    public const int BrandSlugMaxLength = 120;
    public const int BrandLogoUrlMaxLength = 500;
    public const int DisplayNameMaxLength = 100;
    public const int UnitMaxLength = 24;
    public const int SkuMaxLength = 64;
    public const int TitleMaxLength = 200;
    public const int VariantNameMaxLength = 150;
    public const int SwatchHexMaxLength = 16;
    public const int VariantImageUrlMaxLength = 1024;
    public const int MaxPage = 10_000;
    public const int MaxPageSize = 100;
    public const int MaxSearchTermLength = 200;

    public const int ReviewMinRating = 1;
    public const int ReviewMaxRating = 5;
    public const int ReviewAuthorNameMinLength = 2;
    public const int ReviewAuthorNameMaxLength = 120;
    public const int ReviewTitleMaxLength = 200;
    public const int ReviewCommentMinLength = 3;
    public const int ReviewCommentMaxLength = 2000;

    public static readonly Error UnauthorizedError = Error.Unauthorized(
        "Catalog.Unauthorized",
        "Authentication is required to perform this action.");
}
