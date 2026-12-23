using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Presentation.Requests;

public sealed record CreateCouponRequest(
    string Code,
    CouponDiscountType DiscountType,
    decimal DiscountValue,
    decimal? MinOrderAmount,
    int? MaxUsageCount,
    DateTime? ExpiresAtUtc,
    bool IsActive = true);

public sealed record SetCouponActiveRequest(bool IsActive);

public sealed record ValidateCouponRequest(
    string Code,
    decimal Subtotal);
