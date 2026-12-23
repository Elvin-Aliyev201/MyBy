using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Orders.Application.Features.Common;

internal static class OrdersApplicationConstants
{
    public const int StoreSlugMaxLength = 64;
    public const int SessionTokenMaxLength = 128;
    public const int MaxCartItemQuantity = 1000;
    public const int CartExpirationDays = 7;
    public const int CustomerSessionExpirationDays = 30;

    public const int OrderNumberMaxLength = 32;
    public const int CustomerNameMaxLength = 150;
    public const int CustomerPhoneMaxLength = 40;
    public const int CustomerEmailMaxLength = 256;
    public const int CustomerPasswordMinLength = 6;
    public const int CustomerPasswordMaxLength = 128;
    public const int ShippingAddressMaxLength = 500;
    public const int NotesMaxLength = 1000;
    public const int CouponCodeMaxLength = 64;
    public const int CampaignNameMaxLength = 160;
    public const int CampaignDescriptionMaxLength = 500;
    public const int CampaignBadgeTextMaxLength = 60;
    public const int CustomerCrmTagMaxLength = 40;
    public const int CustomerCrmMaxTags = 20;
    public const int CustomerAdminNotesMaxLength = 2000;
    public const int ShippingMethodIdMaxLength = 120;
    public const int MaxPage = 10_000;
    public const int MaxPageSize = 100;

    public const string OrderNumberPrefix = "HPS";
    public const string OrderNumberRandomAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    public const int OrderNumberRandomLength = 10;
    public const string ModulesJsonProperty = "modules";
    public const string CartModuleJsonProperty = "cart";
    public const string OrdersModuleJsonProperty = "orders";

    public static readonly Error UnauthorizedError = Error.Unauthorized(
        "Orders.Unauthorized",
        "Authentication is required to perform this action.");
}
