using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Enums;

namespace HPS.Modules.Configuration.Application.Features.Tenants.Commands.ChangeTenantStatus;

public sealed class ChangeTenantStatusCommandHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    ITenantAuditLogger auditLogger,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext,
    ICacheService cacheService)
    : ICommandHandler<ChangeTenantStatusCommand, TenantResponse>
{
    private const string AuditActionStatusChanged = "tenant.status_changed";
    private const string AuditEntityTenant = "Tenant";

    public async Task<Result<TenantResponse>> HandleAsync(
        ChangeTenantStatusCommand command,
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

        if (command.Status == TenantStatus.Active)
        {
            tenant.Activate();
        }
        else
        {
            tenant.Suspend();
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        await cacheService.RemoveAsync(
            CacheKeys.StoreConfigBySlug(tenant.NormalizedSlug),
            cancellationToken);

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                tenant.Id,
                actorUserId,
                AuditActionStatusChanged,
                AuditEntityTenant,
                tenant.Id.ToString(),
                command.Status.ToString(),
                cancellationToken);
        }

        return tenant.ToTenantResponse();
    }
}
