using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Application.Contracts;

public sealed record CouponResponse(
    Guid Id,
    Guid TenantId,
    string Code,
    CouponDiscountType DiscountType,
    decimal DiscountValue,
    decimal? MinOrderAmount,
    int? MaxUsageCount,
    int CurrentUsageCount,
    DateTime? ExpiresAtUtc,
    bool IsActive,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);

public sealed record ValidateCouponResponse(
    string Code,
    CouponDiscountType DiscountType,
    decimal DiscountValue,
    decimal DiscountAmount,
    decimal FinalSubtotal);

public sealed record GetTenantCouponsQuery(Guid TenantId) : IQuery<IReadOnlyList<CouponResponse>>;

public sealed record CreateCouponCommand(
    Guid TenantId,
    string Code,
    CouponDiscountType DiscountType,
    decimal DiscountValue,
    decimal? MinOrderAmount,
    int? MaxUsageCount,
    DateTime? ExpiresAtUtc,
    bool IsActive = true) : ICommand<CouponResponse>;

public sealed record SetCouponActiveCommand(
    Guid TenantId,
    Guid CouponId,
    bool IsActive) : ICommand<CouponResponse>;

public sealed record DeleteCouponCommand(
    Guid TenantId,
    Guid CouponId) : ICommand;

public sealed record ValidateStorefrontCouponQuery(
    string StoreSlug,
    string Code,
    decimal Subtotal) : IQuery<ValidateCouponResponse>;
