using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Common;

internal static class OrdersTenantAuthorizationHelper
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
            return OrdersApplicationConstants.UnauthorizedError;
        }

        var decision = await tenantLookupService.CheckAccessAsync(
            tenantId,
            userId.Value,
            requiredPermission,
            cancellationToken);

        if (!decision.TenantExists || decision.Tenant is null)
        {
            return OrdersErrors.TenantNotFound;
        }

        if (!decision.HasAccess)
        {
            return OrdersErrors.TenantAccessDenied;
        }

        return decision.Tenant;
    }
}
