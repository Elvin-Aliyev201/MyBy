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
        ICurrentUserContext currentUserContext,
        Guid tenantId,
        bool trackChanges,
        CancellationToken cancellationToken)
    {
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return ConfigurationApplicationConstants.UnauthorizedError;
        }

        var tenant = trackChanges
            ? await tenantRepository.GetByIdAsync(tenantId, cancellationToken)
            : await tenantRepository.GetByIdAsNoTrackingAsync(tenantId, cancellationToken);

        if (tenant is null)
        {
            return ConfigurationErrors.TenantNotFound;
        }

        if (tenant.OwnerUserId != userId.Value)
        {
            return ConfigurationErrors.TenantAccessDenied;
        }

        return tenant;
    }
}
