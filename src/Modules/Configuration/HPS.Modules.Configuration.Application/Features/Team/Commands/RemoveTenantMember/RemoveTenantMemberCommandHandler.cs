using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Team.Commands.RemoveTenantMember;

public sealed class RemoveTenantMemberCommandHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    ITenantMemberRepository tenantMemberRepository,
    IUserDirectoryService userDirectoryService,
    ITenantAuditLogger auditLogger,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext)
    : ICommandHandler<RemoveTenantMemberCommand>
{
    private const string AuditActionRemoved = "team.member_removed";
    private const string AuditEntityMember = "TenantMember";

    public async Task<Result> HandleAsync(
        RemoveTenantMemberCommand command,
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

        var users = await userDirectoryService.GetByIdsAsync([member.UserId], cancellationToken);
        users.TryGetValue(member.UserId, out var userInfo);

        tenantMemberRepository.Remove(member);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        await auditLogger.LogAsync(
            command.TenantId,
            actorUserId.Value,
            AuditActionRemoved,
            AuditEntityMember,
            member.Id.ToString(),
            userInfo?.Email ?? member.UserId.ToString(),
            cancellationToken);

        return Result.Success();
    }
}
