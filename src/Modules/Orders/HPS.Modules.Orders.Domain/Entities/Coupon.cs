using HPS.BuildingBlocks.Domain.Primitives;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Domain.Enums;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Domain.Entities;

public sealed class Coupon : AggregateRoot, IAuditableEntity
{
    private Coupon()
    {
    }

    private Coupon(
        Guid id,
        Guid tenantId,
        string code,
        string normalizedCode,
        CouponDiscountType discountType,
        decimal discountValue,
        decimal? minOrderAmount,
        int? maxUsageCount,
        DateTime? expiresAtUtc,
        bool isActive)
        : base(id)
    {
        TenantId = tenantId;
        Code = code;
        NormalizedCode = normalizedCode;
        DiscountType = discountType;
        DiscountValue = discountValue;
        MinOrderAmount = minOrderAmount;
        MaxUsageCount = maxUsageCount;
        CurrentUsageCount = 0;
        ExpiresAtUtc = expiresAtUtc;
        IsActive = isActive;
    }

    public Guid TenantId { get; private set; }
    public string Code { get; private set; } = string.Empty;
    public string NormalizedCode { get; private set; } = string.Empty;
    public CouponDiscountType DiscountType { get; private set; }
    public decimal DiscountValue { get; private set; }
    public decimal? MinOrderAmount { get; private set; }
    public int? MaxUsageCount { get; private set; }
    public int CurrentUsageCount { get; private set; }
    public DateTime? ExpiresAtUtc { get; private set; }
    public bool IsActive { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static string NormalizeCode(string code)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(code);
        return code.Trim().ToUpperInvariant();
    }

    public static Coupon Create(
        Guid tenantId,
        string code,
        CouponDiscountType discountType,
        decimal discountValue,
        decimal? minOrderAmount,
        int? maxUsageCount,
        DateTime? expiresAtUtc,
        bool isActive = true)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(code);

        if (!Enum.IsDefined(discountType))
        {
            throw new ArgumentOutOfRangeException(nameof(discountType));
        }

        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(discountValue, 0m);

        if (discountType == CouponDiscountType.Percentage && discountValue > 100m)
        {
            throw new ArgumentOutOfRangeException(nameof(discountValue), "Percentage discount cannot exceed 100.");
        }

        if (minOrderAmount.HasValue)
        {
            ArgumentOutOfRangeException.ThrowIfNegative(minOrderAmount.Value);
        }

        if (maxUsageCount.HasValue)
        {
            ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(maxUsageCount.Value, 0);
        }

        var trimmedCode = code.Trim();
        var normalizedCode = NormalizeCode(trimmedCode);
        var normalizedExpiresAtUtc = expiresAtUtc.HasValue
            ? (expiresAtUtc.Value.Kind == DateTimeKind.Unspecified
                ? DateTime.SpecifyKind(expiresAtUtc.Value, DateTimeKind.Utc)
                : expiresAtUtc.Value.ToUniversalTime())
            : (DateTime?)null;

        return new Coupon(
            Guid.NewGuid(),
            tenantId,
            trimmedCode,
            normalizedCode,
            discountType,
            discountValue,
            minOrderAmount,
            maxUsageCount,
            normalizedExpiresAtUtc,
            isActive);
    }

    public void SetActive(bool isActive)
    {
        IsActive = isActive;
    }

    public void IncrementUsage()
    {
        CurrentUsageCount++;
    }

    public Result<decimal> CalculateDiscount(decimal subtotal, DateTime utcNow)
    {
        if (!IsActive)
        {
            return OrdersErrors.CouponInactive;
        }

        if (ExpiresAtUtc.HasValue && ExpiresAtUtc.Value <= utcNow)
        {
            return OrdersErrors.CouponExpired;
        }

        if (MaxUsageCount.HasValue && CurrentUsageCount >= MaxUsageCount.Value)
        {
            return OrdersErrors.CouponUsageLimitReached;
        }

        if (MinOrderAmount.HasValue && subtotal < MinOrderAmount.Value)
        {
            return OrdersErrors.CouponMinOrderNotMet;
        }

        if (subtotal <= 0m)
        {
            return 0m;
        }

        var discount = DiscountType switch
        {
            CouponDiscountType.Percentage => Math.Min(
                subtotal,
                Math.Round(subtotal * (DiscountValue / 100m), 2, MidpointRounding.AwayFromZero)),
            CouponDiscountType.FixedAmount => Math.Min(
                Math.Round(DiscountValue, 2, MidpointRounding.AwayFromZero),
                subtotal),
            _ => 0m
        };

        return Math.Round(Math.Max(0m, discount), 2, MidpointRounding.AwayFromZero);
    }
}
