using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Orders.Application.Contracts;

public sealed record BulkUpdateOrderStatusCommand(
    Guid TenantId,
    IReadOnlyList<Guid> OrderIds,
    OrderStatus Status) : ICommand<BulkUpdateOrderStatusResponse>;

public sealed record BulkUpdateOrderStatusResponse(
    int UpdatedCount,
    int SkippedCount,
    IReadOnlyList<Guid> UpdatedIds,
    IReadOnlyList<string> Errors);

public sealed record OrderInvoicePdfResult(
    byte[] Content,
    string FileName);

public sealed record GetOrderInvoicePdfQuery(
    Guid TenantId,
    Guid OrderId) : IQuery<OrderInvoicePdfResult>;
