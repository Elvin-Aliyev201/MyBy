using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Domain.Enums;

namespace HPS.Modules.Configuration.Application.Features.Team.Commands.UpdateTenantMember;

public sealed record UpdateTenantMemberCommand(
    Guid TenantId,
    Guid MemberId,
    TenantMemberRole Role,
    IReadOnlyList<string> Permissions,
    TenantMemberStatus Status) : ICommand<TenantMemberResponse>;
