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
        CancellationToken cancellationToken)
    {
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return OrdersApplicationConstants.UnauthorizedError;
        }

        var tenant = await tenantLookupService.GetByIdAsync(tenantId, cancellationToken);
        if (tenant is null)
        {
            return OrdersErrors.TenantNotFound;
        }

        if (tenant.OwnerUserId != userId.Value)
        {
            return OrdersErrors.TenantAccessDenied;
        }

        return tenant;
    }
}
