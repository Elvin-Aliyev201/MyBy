using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;

namespace HPS.Modules.Configuration.Application.Features.Tenants.Commands.UpdateTenant;

public sealed class UpdateTenantCommandHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    ITenantAuditLogger auditLogger,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext,
    ICacheService cacheService)
    : ICommandHandler<UpdateTenantCommand, TenantResponse>
{
    private const string AuditActionUpdated = "tenant.updated";
    private const string AuditEntityTenant = "Tenant";

    public async Task<Result<TenantResponse>> HandleAsync(
        UpdateTenantCommand command,
        CancellationToken cancellationToken)
    {
        var tenantResult = await TenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantRepository,
            tenantAccessService,
            currentUserContext,
            command.TenantId,
            TenantPermissions.SettingsManage,
            trackChanges: true,
            cancellationToken);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var tenant = tenantResult.Value;
        var previousNormalizedSlug = tenant.NormalizedSlug;
        tenant.Rename(command.Name);
        tenant.UpdateBranding(command.LogoUrl, command.FaviconUrl);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        await cacheService.RemoveAsync(
            CacheKeys.StoreConfigBySlug(previousNormalizedSlug),
            cancellationToken);

        if (!string.Equals(previousNormalizedSlug, tenant.NormalizedSlug, StringComparison.Ordinal))
        {
            await cacheService.RemoveAsync(
                CacheKeys.StoreConfigBySlug(tenant.NormalizedSlug),
                cancellationToken);
        }

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                tenant.Id,
                actorUserId,
                AuditActionUpdated,
                AuditEntityTenant,
                tenant.Id.ToString(),
                tenant.Name,
                cancellationToken);
        }

        return tenant.ToTenantResponse();
    }
}
