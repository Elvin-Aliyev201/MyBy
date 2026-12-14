using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Orders.Application.Contracts;

public sealed record AbandonedCartItemSummary(
    Guid ProductId,
    string ProductTitle,
    string Sku,
    string? VariantName,
    int Quantity,
    decimal UnitPrice,
    decimal LineTotal);

public sealed record AbandonedCartSummaryItem(
    Guid CartId,
    string Status,
    int ItemsCount,
    decimal TotalAmount,
    string Currency,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc,
    DateTime ExpiresAtUtc,
    IReadOnlyList<AbandonedCartItemSummary> Items);

public sealed record AbandonedCartsPagedResponse(
    IReadOnlyList<AbandonedCartSummaryItem> Items,
    int TotalCount,
    int Page,
    int PageSize,
    int TotalPages,
    decimal TotalAbandonedValue,
    int AbandonedCount,
    int ActiveCount);

public sealed record GetAbandonedCartsQuery(
    Guid TenantId,
    int Page = 1,
    int PageSize = 20,
    bool IncludeActive = true) : IQuery<AbandonedCartsPagedResponse>;
