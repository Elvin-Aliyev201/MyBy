using HPS.BuildingBlocks.Domain.Primitives;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Domain.Entities;

public sealed class Campaign : AggregateRoot, IAuditableEntity
{
    private Campaign()
    {
    }

    private Campaign(
        Guid id,
        Guid tenantId,
        string name,
        string? description,
        string? badgeText,
        CouponDiscountType discountType,
        decimal discountValue,
        decimal? minOrderAmount,
        DateTime startsAtUtc,
        DateTime endsAtUtc,
        bool isFlashSale,
        bool isActive,
        int priority)
        : base(id)
    {
        TenantId = tenantId;
        Name = name.Trim();
        Description = NormalizeOptional(description);
        BadgeText = NormalizeOptional(badgeText);
        DiscountType = discountType;
        DiscountValue = Math.Round(discountValue, 2, MidpointRounding.AwayFromZero);
        MinOrderAmount = minOrderAmount.HasValue
            ? Math.Round(minOrderAmount.Value, 2, MidpointRounding.AwayFromZero)
            : null;
        StartsAtUtc = EnsureUtc(startsAtUtc);
        EndsAtUtc = EnsureUtc(endsAtUtc);
        IsFlashSale = isFlashSale;
        IsActive = isActive;
        Priority = priority;
        AppliedOrdersCount = 0;
        TotalDiscountGiven = 0m;
    }

    public Guid TenantId { get; private set; }
    public string Name { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public string? BadgeText { get; private set; }
    public CouponDiscountType DiscountType { get; private set; }
    public decimal DiscountValue { get; private set; }
    public decimal? MinOrderAmount { get; private set; }
    public DateTime StartsAtUtc { get; private set; }
    public DateTime EndsAtUtc { get; private set; }
    public bool IsFlashSale { get; private set; }
    public bool IsActive { get; private set; }
    public int Priority { get; private set; }
    public int AppliedOrdersCount { get; private set; }
    public decimal TotalDiscountGiven { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static Campaign Create(
        Guid tenantId,
        string name,
        string? description,
        string? badgeText,
        CouponDiscountType discountType,
        decimal discountValue,
        decimal? minOrderAmount,
        DateTime startsAtUtc,
        DateTime endsAtUtc,
        bool isFlashSale,
        bool isActive,
        int priority)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        ValidateInputs(name, discountType, discountValue, minOrderAmount, startsAtUtc, endsAtUtc);

        return new Campaign(
            Guid.NewGuid(),
            tenantId,
            name,
            description,
            badgeText,
            discountType,
            discountValue,
            minOrderAmount,
            startsAtUtc,
            endsAtUtc,
            isFlashSale,
            isActive,
            priority);
    }

    public void Update(
        string name,
        string? description,
        string? badgeText,
        CouponDiscountType discountType,
        decimal discountValue,
        decimal? minOrderAmount,
        DateTime startsAtUtc,
        DateTime endsAtUtc,
        bool isFlashSale,
        bool isActive,
        int priority)
    {
        ValidateInputs(name, discountType, discountValue, minOrderAmount, startsAtUtc, endsAtUtc);

        Name = name.Trim();
        Description = NormalizeOptional(description);
        BadgeText = NormalizeOptional(badgeText);
        DiscountType = discountType;
        DiscountValue = Math.Round(discountValue, 2, MidpointRounding.AwayFromZero);
        MinOrderAmount = minOrderAmount.HasValue
            ? Math.Round(minOrderAmount.Value, 2, MidpointRounding.AwayFromZero)
            : null;
        StartsAtUtc = EnsureUtc(startsAtUtc);
        EndsAtUtc = EnsureUtc(endsAtUtc);
        IsFlashSale = isFlashSale;
        IsActive = isActive;
        Priority = priority;
    }

    public void SetActive(bool isActive) => IsActive = isActive;

    public bool IsLiveAt(DateTime utcNow) =>
        IsActive && StartsAtUtc <= utcNow && EndsAtUtc >= utcNow;

    public decimal CalculateDiscount(decimal subtotal)
    {
        if (subtotal <= 0m)
        {
            return 0m;
        }

        if (MinOrderAmount.HasValue && subtotal < MinOrderAmount.Value)
        {
            return 0m;
        }

        var raw = DiscountType == CouponDiscountType.Percentage
            ? subtotal * (DiscountValue / 100m)
            : DiscountValue;

        var capped = Math.Min(subtotal, Math.Max(0m, raw));
        return Math.Round(capped, 2, MidpointRounding.AwayFromZero);
    }

    public void RecordUsage(decimal discountAmount)
    {
        if (discountAmount < 0m)
        {
            throw new ArgumentOutOfRangeException(nameof(discountAmount));
        }

        AppliedOrdersCount++;
        TotalDiscountGiven = Math.Round(TotalDiscountGiven + discountAmount, 2, MidpointRounding.AwayFromZero);
    }

    private static void ValidateInputs(
        string name,
        CouponDiscountType discountType,
        decimal discountValue,
        decimal? minOrderAmount,
        DateTime startsAtUtc,
        DateTime endsAtUtc)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(name);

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

        if (EnsureUtc(endsAtUtc) <= EnsureUtc(startsAtUtc))
        {
            throw new ArgumentException("Campaign end time must be after start time.", nameof(endsAtUtc));
        }
    }

    private static DateTime EnsureUtc(DateTime value) =>
        value.Kind switch
        {
            DateTimeKind.Utc => value,
            DateTimeKind.Local => DateTime.SpecifyKind(value.ToUniversalTime(), DateTimeKind.Utc),
            _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
        };

    private static string? NormalizeOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
