using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Orders.Domain.Entities;

namespace HPS.Modules.Orders.Application.Abstractions;

public interface IStoreCustomerRepository : IRepository<StoreCustomer>
{
    Task<bool> ExistsByEmailAsync(
        Guid tenantId,
        string normalizedEmail,
        CancellationToken cancellationToken = default);

    Task<StoreCustomer?> GetByEmailAsync(
        Guid tenantId,
        string normalizedEmail,
        CancellationToken cancellationToken = default);

    Task<StoreCustomer?> GetBySessionTokenAsync(
        Guid tenantId,
        string rawSessionToken,
        DateTime utcNow,
        CancellationToken cancellationToken = default);

    Task<StoreCustomer?> GetBySessionTokenAsNoTrackingAsync(
        Guid tenantId,
        string rawSessionToken,
        DateTime utcNow,
        CancellationToken cancellationToken = default);

    Task<StoreCustomer?> GetByIdForTenantAsync(
        Guid tenantId,
        Guid customerId,
        CancellationToken cancellationToken = default);

    Task<StoreCustomer?> GetByIdForTenantAsNoTrackingAsync(
        Guid tenantId,
        Guid customerId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<(StoreCustomer Customer, int OrdersCount, decimal TotalSpent, DateTime? LastOrderAtUtc)>> GetWithOrdersCountByTenantAsNoTrackingAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default);
}
