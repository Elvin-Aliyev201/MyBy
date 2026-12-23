using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Team.Queries.GetMyTenantAccess;

public sealed class GetMyTenantAccessQueryHandler(
    ITenantAccessService tenantAccessService,
    ICurrentUserContext currentUserContext)
    : IQueryHandler<GetMyTenantAccessQuery, TenantAccessResponse>
{
    public async Task<Result<TenantAccessResponse>> HandleAsync(
        GetMyTenantAccessQuery query,
        CancellationToken cancellationToken)
    {
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return ConfigurationApplicationConstants.UnauthorizedError;
        }

        var decision = await tenantAccessService.CheckAccessAsync(
            query.TenantId,
            userId.Value,
            requiredPermission: null,
            cancellationToken);

        if (!decision.TenantExists)
        {
            return ConfigurationErrors.TenantNotFound;
        }

        if (!decision.HasAccess)
        {
            return ConfigurationErrors.TenantAccessDenied;
        }

        var sortedPermissions = decision.Permissions
            .OrderBy(p => p, StringComparer.Ordinal)
            .ToArray();

        return new TenantAccessResponse(
            query.TenantId,
            decision.IsOwner,
            decision.Role ?? string.Empty,
            sortedPermissions);
    }
}
