using HPS.BuildingBlocks.Application.Abstractions;
using HPS.Modules.Configuration.Infrastructure.Persistence;

namespace HPS.Modules.Configuration.Infrastructure.Services;

public sealed class TenantAccessService(ConfigurationDbContext dbContext) : ITenantAccessService
{
    public Task<TenantAccessDecision> CheckAccessAsync(
        Guid tenantId,
        Guid userId,
        string? requiredPermission = null,
        CancellationToken cancellationToken = default) =>
        TenantAccessEvaluator.CheckAccessAsync(dbContext, tenantId, userId, requiredPermission, cancellationToken);

    public Task<IReadOnlyList<Guid>> GetAccessibleTenantIdsAsync(
        Guid userId,
        CancellationToken cancellationToken = default) =>
        TenantAccessEvaluator.GetAccessibleTenantIdsAsync(dbContext, userId, cancellationToken);
}
