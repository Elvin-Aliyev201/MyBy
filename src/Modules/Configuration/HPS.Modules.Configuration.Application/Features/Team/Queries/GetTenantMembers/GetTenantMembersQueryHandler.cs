using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Team.Queries.GetTenantMembers;

public sealed class GetTenantMembersQueryHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    ITenantMemberRepository tenantMemberRepository,
    IUserDirectoryService userDirectoryService,
    ICurrentUserContext currentUserContext)
    : IQueryHandler<GetTenantMembersQuery, IReadOnlyList<TenantMemberResponse>>
{
    private const string OwnerRoleName = "Owner";
    private const string ActiveStatusName = "Active";

    public async Task<Result<IReadOnlyList<TenantMemberResponse>>> HandleAsync(
        GetTenantMembersQuery query,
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
            TenantPermissions.TeamManage,
            cancellationToken);

        if (!decision.TenantExists)
        {
            return ConfigurationErrors.TenantNotFound;
        }

        if (!decision.HasAccess)
        {
            return ConfigurationErrors.TenantAccessDenied;
        }

        var tenant = await tenantRepository.GetByIdAsNoTrackingAsync(query.TenantId, cancellationToken);
        if (tenant is null)
        {
            return ConfigurationErrors.TenantNotFound;
        }

        var members = await tenantMemberRepository.GetByTenantIdAsync(query.TenantId, cancellationToken);
        var userIds = members
            .Select(m => m.UserId)
            .Append(tenant.OwnerUserId)
            .Distinct()
            .ToArray();

        var usersById = await userDirectoryService.GetByIdsAsync(userIds, cancellationToken);

        var result = new List<TenantMemberResponse>(members.Count + 1);
        usersById.TryGetValue(tenant.OwnerUserId, out var ownerInfo);

        result.Add(new TenantMemberResponse(
            tenant.OwnerUserId,
            tenant.Id,
            tenant.OwnerUserId,
            ownerInfo?.Email ?? string.Empty,
            ownerInfo?.FullName ?? OwnerRoleName,
            ownerInfo?.AvatarUrl,
            OwnerRoleName,
            ActiveStatusName,
            IsOwner: true,
            TenantPermissions.All.OrderBy(p => p, StringComparer.Ordinal).ToArray(),
            tenant.CreatedAtUtc));

        foreach (var member in members)
        {
            if (member.UserId == tenant.OwnerUserId)
            {
                continue;
            }

            usersById.TryGetValue(member.UserId, out var userInfo);
            result.Add(new TenantMemberResponse(
                member.Id,
                member.TenantId,
                member.UserId,
                userInfo?.Email ?? string.Empty,
                userInfo?.FullName ?? string.Empty,
                userInfo?.AvatarUrl,
                member.Role.ToString(),
                member.Status.ToString(),
                IsOwner: false,
                member.GetPermissions().OrderBy(p => p, StringComparer.Ordinal).ToArray(),
                member.CreatedAtUtc));
        }

        return result;
    }
}
