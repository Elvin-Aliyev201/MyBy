using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Application.Features.Team.Common;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Team.Commands.UpdateTenantMember;

public sealed class UpdateTenantMemberCommandHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    ITenantMemberRepository tenantMemberRepository,
    IUserDirectoryService userDirectoryService,
    ITenantAuditLogger auditLogger,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext)
    : ICommandHandler<UpdateTenantMemberCommand, TenantMemberResponse>
{
    private const string AuditActionUpdated = "team.member_updated";
    private const string AuditEntityMember = "TenantMember";

    public async Task<Result<TenantMemberResponse>> HandleAsync(
        UpdateTenantMemberCommand command,
        CancellationToken cancellationToken)
    {
        var actorUserId = currentUserContext.UserId;
        if (!actorUserId.HasValue || actorUserId.Value == Guid.Empty)
        {
            return ConfigurationApplicationConstants.UnauthorizedError;
        }

        var decision = await tenantAccessService.CheckAccessAsync(
            command.TenantId,
            actorUserId.Value,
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

        var tenant = await tenantRepository.GetByIdAsNoTrackingAsync(command.TenantId, cancellationToken);
        if (tenant is null)
        {
            return ConfigurationErrors.TenantNotFound;
        }

        if (command.MemberId == tenant.OwnerUserId)
        {
            return ConfigurationErrors.TenantMemberCannotModifyOwner;
        }

        var member = await tenantMemberRepository.GetByIdForTenantAsync(
            command.TenantId,
            command.MemberId,
            cancellationToken);

        if (member is null)
        {
            return ConfigurationErrors.TenantMemberNotFound;
        }

        if (member.UserId == tenant.OwnerUserId)
        {
            return ConfigurationErrors.TenantMemberCannotModifyOwner;
        }

        if (!decision.IsOwner &&
            (member.UserId == actorUserId.Value ||
             member.GetPermissions().Any(p => !decision.Permissions.Contains(p))))
        {
            return ConfigurationErrors.TenantAccessDenied;
        }

        var permissionsResult = TenantRolePresets.ResolvePermissions(command.Role, command.Permissions);
        if (permissionsResult.IsFailure)
        {
            return permissionsResult.Error;
        }

        if (!decision.IsOwner && permissionsResult.Value.Any(p => !decision.Permissions.Contains(p)))
        {
            return ConfigurationErrors.TenantAccessDenied;
        }

        member.UpdateAccess(command.Role, permissionsResult.Value, command.Status);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        var users = await userDirectoryService.GetByIdsAsync([member.UserId], cancellationToken);
        users.TryGetValue(member.UserId, out var userInfo);

        await auditLogger.LogAsync(
            command.TenantId,
            actorUserId.Value,
            AuditActionUpdated,
            AuditEntityMember,
            member.Id.ToString(),
            $"{userInfo?.Email ?? member.UserId.ToString()} -> {command.Role} / {command.Status}",
            cancellationToken);

        return new TenantMemberResponse(
            member.Id,
            member.TenantId,
            member.UserId,
            userInfo?.Email ?? string.Empty,
            userInfo?.FullName ?? string.Empty,
            userInfo?.AvatarUrl,
            member.Role.ToString(),
            member.Status.ToString(),
            IsOwner: false,
            permissionsResult.Value,
            member.CreatedAtUtc);
    }
}
