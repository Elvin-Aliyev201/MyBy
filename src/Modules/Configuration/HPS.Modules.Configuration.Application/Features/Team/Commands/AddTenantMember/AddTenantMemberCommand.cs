using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Domain.Enums;

namespace HPS.Modules.Configuration.Application.Features.Team.Commands.AddTenantMember;

public sealed record AddTenantMemberCommand(
    Guid TenantId,
    string Email,
    TenantMemberRole Role,
    IReadOnlyList<string>? Permissions) : ICommand<TenantMemberResponse>;
