using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Features.Team.Commands.RemoveTenantMember;

public sealed record RemoveTenantMemberCommand(Guid TenantId, Guid MemberId) : ICommand;
