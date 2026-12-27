using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Ai.Application.Features.Common;

internal static class AiTenantAuthorization
{
    private static readonly Error UnauthenticatedError = Error.Unauthorized(
        "Ai.Unauthorized",
        "Authentication is required.");

    private static readonly Error TenantNotFoundError = Error.NotFound(
        "Ai.TenantNotFound",
        "The specified tenant was not found.");

    private static readonly Error ForbiddenError = Error.Forbidden(
        "Ai.Forbidden",
        "You do not have permission to manage AI Store Builder for this tenant.");

    public static async Task<Result<Guid>> EnsureStudioManageAsync(
        Guid tenantId,
        ICurrentUserContext currentUserContext,
        ITenantAccessService tenantAccessService,
        CancellationToken cancellationToken)
    {
        return await EnsurePermissionAsync(
            tenantId,
            TenantPermissions.StudioManage,
            currentUserContext,
            tenantAccessService,
            cancellationToken);
    }

    public static async Task<Result<Guid>> EnsureCatalogManageAsync(
        Guid tenantId,
        ICurrentUserContext currentUserContext,
        ITenantAccessService tenantAccessService,
        CancellationToken cancellationToken)
    {
        return await EnsurePermissionAsync(
            tenantId,
            TenantPermissions.CatalogManage,
            currentUserContext,
            tenantAccessService,
            cancellationToken);
    }

    public static async Task<Result<Guid>> EnsureStudioOrAnalyticsAsync(
        Guid tenantId,
        ICurrentUserContext currentUserContext,
        ITenantAccessService tenantAccessService,
        CancellationToken cancellationToken)
    {
        if (!currentUserContext.IsAuthenticated || currentUserContext.UserId is null)
        {
            return Result.Failure<Guid>(UnauthenticatedError);
        }

        var userId = currentUserContext.UserId.Value;
        var studioDecision = await tenantAccessService.CheckAccessAsync(
            tenantId,
            userId,
            TenantPermissions.StudioManage,
            cancellationToken);

        if (!studioDecision.TenantExists)
        {
            return Result.Failure<Guid>(TenantNotFoundError);
        }

        if (studioDecision.HasAccess)
        {
            return Result.Success(userId);
        }

        var analyticsDecision = await tenantAccessService.CheckAccessAsync(
            tenantId,
            userId,
            TenantPermissions.AnalyticsView,
            cancellationToken);

        if (!analyticsDecision.HasAccess)
        {
            return Result.Failure<Guid>(ForbiddenError);
        }

        return Result.Success(userId);
    }

    private static async Task<Result<Guid>> EnsurePermissionAsync(
        Guid tenantId,
        string permission,
        ICurrentUserContext currentUserContext,
        ITenantAccessService tenantAccessService,
        CancellationToken cancellationToken)
    {
        if (!currentUserContext.IsAuthenticated || currentUserContext.UserId is null)
        {
            return Result.Failure<Guid>(UnauthenticatedError);
        }

        var userId = currentUserContext.UserId.Value;
        var decision = await tenantAccessService.CheckAccessAsync(
            tenantId,
            userId,
            permission,
            cancellationToken);

        if (!decision.TenantExists)
        {
            return Result.Failure<Guid>(TenantNotFoundError);
        }

        if (!decision.HasAccess)
        {
            return Result.Failure<Guid>(ForbiddenError);
        }

        return Result.Success(userId);
    }
}
