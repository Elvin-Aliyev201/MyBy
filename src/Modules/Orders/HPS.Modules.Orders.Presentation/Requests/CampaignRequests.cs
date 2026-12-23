using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Presentation.Requests;

public sealed record CreateCampaignRequest(
    string Name,
    string? Description,
    string? BadgeText,
    CouponDiscountType DiscountType,
    decimal DiscountValue,
    decimal? MinOrderAmount,
    DateTime StartsAtUtc,
    DateTime EndsAtUtc,
    bool IsFlashSale = false,
    bool IsActive = true,
    int Priority = 0);

public sealed record UpdateCampaignRequest(
    string Name,
    string? Description,
    string? BadgeText,
    CouponDiscountType DiscountType,
    decimal DiscountValue,
    decimal? MinOrderAmount,
    DateTime StartsAtUtc,
    DateTime EndsAtUtc,
    bool IsFlashSale = false,
    bool IsActive = true,
    int Priority = 0);

public sealed record SetCampaignActiveRequest(bool IsActive);
