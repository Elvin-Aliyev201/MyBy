using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Application.Contracts;

public sealed record CampaignResponse(
    Guid Id,
    Guid TenantId,
    string Name,
    string? Description,
    string? BadgeText,
    CouponDiscountType DiscountType,
    decimal DiscountValue,
    decimal? MinOrderAmount,
    DateTime StartsAtUtc,
    DateTime EndsAtUtc,
    bool IsFlashSale,
    bool IsActive,
    int Priority,
    int AppliedOrdersCount,
    decimal TotalDiscountGiven,
    bool IsCurrentlyLive,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);

public sealed record GetTenantCampaignsQuery(Guid TenantId) : IQuery<IReadOnlyList<CampaignResponse>>;

public sealed record GetStorefrontActiveCampaignsQuery(string StoreSlug) : IQuery<IReadOnlyList<CampaignResponse>>;

public sealed record CreateCampaignCommand(
    Guid TenantId,
    string Name,
    string? Description,
    string? BadgeText,
    CouponDiscountType DiscountType,
    decimal DiscountValue,
    decimal? MinOrderAmount,
    DateTime StartsAtUtc,
    DateTime EndsAtUtc,
    bool IsFlashSale,
    bool IsActive,
    int Priority) : ICommand<CampaignResponse>;

public sealed record UpdateCampaignCommand(
    Guid TenantId,
    Guid CampaignId,
    string Name,
    string? Description,
    string? BadgeText,
    CouponDiscountType DiscountType,
    decimal DiscountValue,
    decimal? MinOrderAmount,
    DateTime StartsAtUtc,
    DateTime EndsAtUtc,
    bool IsFlashSale,
    bool IsActive,
    int Priority) : ICommand<CampaignResponse>;

public sealed record SetCampaignActiveCommand(
    Guid TenantId,
    Guid CampaignId,
    bool IsActive) : ICommand<CampaignResponse>;

public sealed record DeleteCampaignCommand(
    Guid TenantId,
    Guid CampaignId) : ICommand;
