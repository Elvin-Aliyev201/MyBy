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
        CancellationToken cancellationToken)
    {
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return CatalogApplicationConstants.UnauthorizedError;
        }

        var tenant = await tenantLookupService.GetByIdAsync(tenantId, cancellationToken);
        if (tenant is null)
        {
            return CatalogErrors.TenantNotFound;
        }

        if (tenant.OwnerUserId != userId.Value)
        {
            return CatalogErrors.TenantAccessDenied;
        }

        return tenant;
    }
}
