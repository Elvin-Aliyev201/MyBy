using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Orders.Application.Contracts;

public sealed record StoreCustomerAuthResponse(
    Guid CustomerId,
    string FullName,
    string Email,
    string Phone,
    string? DefaultAddress,
    string SessionToken);

public sealed record StoreCustomerMeResponse(
    Guid CustomerId,
    string FullName,
    string Email,
    string Phone,
    string? DefaultAddress,
    DateTime CreatedAtUtc,
    IReadOnlyList<OrderResponse> Orders);

public sealed record AdminCustomerSummaryResponse(
    Guid Id,
    string FullName,
    string Email,
    string Phone,
    string? DefaultAddress,
    int OrdersCount,
    DateTime CreatedAtUtc,
    decimal TotalSpent,
    IReadOnlyList<string> Tags,
    DateTime? LastOrderAtUtc);

public sealed record AdminCustomerDetailResponse(
    Guid Id,
    string FullName,
    string Email,
    string Phone,
    string? DefaultAddress,
    IReadOnlyList<string> Tags,
    string? AdminNotes,
    int OrdersCount,
    int CompletedOrdersCount,
    int CancelledOrdersCount,
    decimal TotalSpent,
    decimal AverageOrderValue,
    DateTime? LastOrderAtUtc,
    DateTime CreatedAtUtc,
    IReadOnlyList<OrderResponse> Orders);

public sealed record RegisterStoreCustomerCommand(
    string StoreSlug,
    string FullName,
    string Email,
    string Phone,
    string Password,
    string? DefaultAddress) : ICommand<StoreCustomerAuthResponse>;

public sealed record LoginStoreCustomerCommand(
    string StoreSlug,
    string Email,
    string Password) : ICommand<StoreCustomerAuthResponse>;

public sealed record GetStoreCustomerMeQuery(
    string StoreSlug,
    string SessionToken) : IQuery<StoreCustomerMeResponse>;

public sealed record UpdateStoreCustomerMeCommand(
    string StoreSlug,
    string SessionToken,
    string FullName,
    string Phone,
    string? DefaultAddress) : ICommand<StoreCustomerMeResponse>;

public sealed record LogoutStoreCustomerCommand(
    string StoreSlug,
    string SessionToken) : ICommand;

public sealed record GetTenantCustomersQuery(Guid TenantId)
    : IQuery<IReadOnlyList<AdminCustomerSummaryResponse>>;

public sealed record GetTenantCustomerDetailQuery(
    Guid TenantId,
    Guid CustomerId) : IQuery<AdminCustomerDetailResponse>;

public sealed record UpdateCustomerCrmCommand(
    Guid TenantId,
    Guid CustomerId,
    IReadOnlyList<string> Tags,
    string? AdminNotes) : ICommand<AdminCustomerDetailResponse>;

public sealed record DeleteCustomerCommand(
    Guid TenantId,
    Guid CustomerId) : ICommand;
