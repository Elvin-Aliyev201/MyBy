using HPS.BuildingBlocks.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Enums;
using HPS.Modules.Configuration.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Configuration.Infrastructure.Services;

public sealed class TenantLookupService(ConfigurationDbContext dbContext) : ITenantLookupService
{
    public async Task<TenantInfo?> GetByIdAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default) =>
        await dbContext.Tenants
            .AsNoTracking()
            .Where(t => t.Id == tenantId)
            .Select(t => new TenantInfo(
                t.Id,
                t.OwnerUserId,
                t.Slug,
                t.Name,
                t.Status == TenantStatus.Active))
            .FirstOrDefaultAsync(cancellationToken);

    public async Task<TenantInfo?> GetBySlugAsync(
        string slug,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(slug))
        {
            return null;
        }

        var normalizedSlug = slug.Trim().ToUpperInvariant();

        return await dbContext.Tenants
            .AsNoTracking()
            .Where(t => t.NormalizedSlug == normalizedSlug)
            .Select(t => new TenantInfo(
                t.Id,
                t.OwnerUserId,
                t.Slug,
                t.Name,
                t.Status == TenantStatus.Active))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public Task<TenantAccessDecision> CheckAccessAsync(
        Guid tenantId,
        Guid userId,
        string? requiredPermission = null,
        CancellationToken cancellationToken = default) =>
        TenantAccessEvaluator.CheckAccessAsync(dbContext, tenantId, userId, requiredPermission, cancellationToken);
}
