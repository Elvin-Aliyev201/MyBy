using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Orders.Domain.Entities;

namespace HPS.Modules.Orders.Application.Abstractions;

public interface ICampaignRepository : IRepository<Campaign>
{
    Task<Campaign?> GetByIdForTenantAsync(
        Guid tenantId,
        Guid campaignId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Campaign>> GetByTenantAsNoTrackingAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Campaign>> GetLiveByTenantAsync(
        Guid tenantId,
        DateTime utcNow,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Campaign>> GetLiveByTenantAsNoTrackingAsync(
        Guid tenantId,
        DateTime utcNow,
        CancellationToken cancellationToken = default);

    Task<bool> TryRecordUsageAtomicAsync(
        Guid tenantId,
        Guid campaignId,
        decimal discountAmount,
        DateTime utcNow,
        CancellationToken cancellationToken = default);

    Task RevertUsageAtomicAsync(
        Guid tenantId,
        Guid campaignId,
        decimal discountAmount,
        DateTime utcNow,
        CancellationToken cancellationToken = default);
}
