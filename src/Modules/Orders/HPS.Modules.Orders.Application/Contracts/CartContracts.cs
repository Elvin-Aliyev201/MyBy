using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Application.Contracts;

public sealed record CartItemResponse(
    Guid Id,
    Guid ProductId,
    Guid? VariantId,
    string? VariantNameSnapshot,
    string ProductTitleSnapshot,
    string SkuSnapshot,
    int Quantity,
    decimal UnitPriceSnapshot,
    string Currency,
    decimal LineTotal);

public sealed record CartResponse(
    Guid Id,
    Guid TenantId,
    string SessionToken,
    CartStatus Status,
    DateTime ExpiresAtUtc,
    string? Currency,
    decimal TotalAmount,
    IReadOnlyList<CartItemResponse> Items);

public sealed record GetCartQuery(
    string StoreSlug,
    string SessionToken) : IQuery<CartResponse>;

public sealed record AddCartItemCommand(
    string StoreSlug,
    string SessionToken,
    Guid ProductId,
    int Quantity,
    Guid? VariantId = null) : ICommand<CartResponse>;

public sealed record UpdateCartItemCommand(
    string StoreSlug,
    string SessionToken,
    Guid ProductId,
    int Quantity,
    Guid? VariantId = null) : ICommand<CartResponse>;

public sealed record RemoveCartItemCommand(
    string StoreSlug,
    string SessionToken,
    Guid ProductId,
    Guid? VariantId = null) : ICommand<CartResponse>;
