using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Enums;
using HPS.Modules.Configuration.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Configuration.Infrastructure.Services;

internal static class TenantAccessEvaluator
{
    private const string OwnerRoleName = "Owner";

    public static async Task<TenantAccessDecision> CheckAccessAsync(
        ConfigurationDbContext dbContext,
        Guid tenantId,
        Guid userId,
        string? requiredPermission,
        CancellationToken cancellationToken)
    {
        var tenant = await dbContext.Tenants
            .AsNoTracking()
            .Where(t => t.Id == tenantId)
            .Select(t => new TenantInfo(
                t.Id,
                t.OwnerUserId,
                t.Slug,
                t.Name,
                t.Status == TenantStatus.Active))
            .FirstOrDefaultAsync(cancellationToken);

        if (tenant is null)
        {
            return new TenantAccessDecision(
                false,
                false,
                false,
                null,
                new HashSet<string>(StringComparer.Ordinal),
                null);
        }

        if (userId == Guid.Empty)
        {
            return new TenantAccessDecision(
                true,
                false,
                false,
                null,
                new HashSet<string>(StringComparer.Ordinal),
                tenant);
        }

        if (tenant.OwnerUserId == userId)
        {
            return new TenantAccessDecision(
                true,
                true,
                true,
                OwnerRoleName,
                TenantPermissions.All,
                tenant);
        }

        var member = await dbContext.TenantMembers
            .AsNoTracking()
            .Where(m => m.TenantId == tenantId && m.UserId == userId && m.Status == TenantMemberStatus.Active)
            .Select(m => new { m.Role, m.PermissionsJson })
            .FirstOrDefaultAsync(cancellationToken);

        if (member is null)
        {
            return new TenantAccessDecision(
                true,
                false,
                false,
                null,
                new HashSet<string>(StringComparer.Ordinal),
                tenant);
        }

        var permissions = TenantMember.ParsePermissions(member.PermissionsJson);
        var hasPermission = HasRequiredPermission(permissions, requiredPermission);

        return new TenantAccessDecision(
            true,
            hasPermission,
            false,
            member.Role.ToString(),
            permissions,
            tenant);
    }

    private static bool HasRequiredPermission(
        IReadOnlySet<string> permissions,
        string? requiredPermission)
    {
        if (string.IsNullOrWhiteSpace(requiredPermission))
        {
            return true;
        }

        if (permissions.Contains(requiredPermission))
        {
            return true;
        }

        return requiredPermission switch
        {
            TenantPermissions.CatalogRead => permissions.Contains(TenantPermissions.CatalogManage),
            TenantPermissions.OrdersRead => permissions.Contains(TenantPermissions.OrdersManage),
            TenantPermissions.StudioRead => permissions.Contains(TenantPermissions.StudioManage),
            _ => false
        };
    }

    public static async Task<IReadOnlyList<Guid>> GetAccessibleTenantIdsAsync(
        ConfigurationDbContext dbContext,
        Guid userId,
        CancellationToken cancellationToken)
    {
        if (userId == Guid.Empty)
        {
            return [];
        }

        var memberTenantIds = dbContext.TenantMembers
            .AsNoTracking()
            .Where(m => m.UserId == userId && m.Status == TenantMemberStatus.Active)
            .Select(m => m.TenantId);

        return await dbContext.Tenants
            .AsNoTracking()
            .Where(t => t.OwnerUserId == userId || memberTenantIds.Contains(t.Id))
            .OrderBy(t => t.CreatedAtUtc)
            .Select(t => t.Id)
            .ToListAsync(cancellationToken);
    }
}
