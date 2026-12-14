using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Common;

internal static class CatalogTenantAuthorizationHelper
{
    public static async Task<Result<TenantInfo>> GetAuthorizedTenantAsync(
        ITenantLookupService tenantLookupService,
        ICurrentUserContext currentUserContext,
        Guid tenantId,
        CancellationToken cancellationToken,
        string? requiredPermission = null)
    {
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return CatalogApplicationConstants.UnauthorizedError;
        }

        var decision = await tenantLookupService.CheckAccessAsync(
            tenantId,
            userId.Value,
            requiredPermission,
            cancellationToken);

        if (!decision.TenantExists || decision.Tenant is null)
        {
            return CatalogErrors.TenantNotFound;
        }

        if (!decision.HasAccess)
        {
            return CatalogErrors.TenantAccessDenied;
        }

        return decision.Tenant;
    }
}
