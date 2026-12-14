using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Application.Features.Team.Common;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Team.Commands.AddTenantMember;

public sealed class AddTenantMemberCommandHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    ITenantMemberRepository tenantMemberRepository,
    IUserDirectoryService userDirectoryService,
    ITenantAuditLogger auditLogger,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext)
    : ICommandHandler<AddTenantMemberCommand, TenantMemberResponse>
{
    private const string AuditActionAdded = "team.member_added";
    private const string AuditEntityMember = "TenantMember";

    public async Task<Result<TenantMemberResponse>> HandleAsync(
        AddTenantMemberCommand command,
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

        var targetUser = await userDirectoryService.FindByEmailAsync(command.Email, cancellationToken);
        if (targetUser is null)
        {
            return ConfigurationErrors.TenantMemberTargetUserNotFound;
        }

        if (!targetUser.IsActive)
        {
            return ConfigurationErrors.TenantMemberTargetUserInactive;
        }

        if (targetUser.Id == tenant.OwnerUserId)
        {
            return ConfigurationErrors.TenantMemberCannotModifyOwner;
        }

        var existing = await tenantMemberRepository.GetByTenantAndUserAsync(
            command.TenantId,
            targetUser.Id,
            cancellationToken);

        if (existing is not null)
        {
            return ConfigurationErrors.TenantMemberAlreadyExists;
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

        var member = TenantMember.Create(
            command.TenantId,
            targetUser.Id,
            command.Role,
            permissionsResult.Value,
            actorUserId.Value);

        tenantMemberRepository.Add(member);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        await auditLogger.LogAsync(
            command.TenantId,
            actorUserId.Value,
            AuditActionAdded,
            AuditEntityMember,
            member.Id.ToString(),
            $"{targetUser.Email} ({command.Role})",
            cancellationToken);

        return new TenantMemberResponse(
            member.Id,
            member.TenantId,
            member.UserId,
            targetUser.Email,
            targetUser.FullName,
            targetUser.AvatarUrl,
            member.Role.ToString(),
            member.Status.ToString(),
            IsOwner: false,
            permissionsResult.Value,
            member.CreatedAtUtc);
    }
}
