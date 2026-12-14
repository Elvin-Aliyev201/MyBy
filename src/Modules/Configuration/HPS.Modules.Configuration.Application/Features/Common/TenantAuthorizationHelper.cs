using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Common;

internal static class TenantAuthorizationHelper
{
    public static async Task<Result<Tenant>> GetAuthorizedTenantAsync(
        ITenantRepository tenantRepository,
        ITenantAccessService tenantAccessService,
        ICurrentUserContext currentUserContext,
        Guid tenantId,
        string requiredPermission,
        bool trackChanges,
        CancellationToken cancellationToken)
    {
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return ConfigurationApplicationConstants.UnauthorizedError;
        }

        var decision = await tenantAccessService.CheckAccessAsync(
            tenantId,
            userId.Value,
            requiredPermission,
            cancellationToken);

        if (!decision.TenantExists)
        {
            return ConfigurationErrors.TenantNotFound;
        }

        if (!decision.HasAccess)
        {
            return ConfigurationErrors.TenantAccessDenied;
        }

        var tenant = trackChanges
            ? await tenantRepository.GetByIdAsync(tenantId, cancellationToken)
            : await tenantRepository.GetByIdAsNoTrackingAsync(tenantId, cancellationToken);

        if (tenant is null)
        {
            return ConfigurationErrors.TenantNotFound;
        }

        return tenant;
    }
}
