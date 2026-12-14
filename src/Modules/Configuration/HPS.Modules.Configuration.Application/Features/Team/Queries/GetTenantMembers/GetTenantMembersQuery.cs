using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Team.Queries.GetTenantMembers;

public sealed record GetTenantMembersQuery(Guid TenantId) : IQuery<IReadOnlyList<TenantMemberResponse>>;
