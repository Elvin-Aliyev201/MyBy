using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Team.Queries.GetMyTenantAccess;

public sealed record GetMyTenantAccessQuery(Guid TenantId) : IQuery<TenantAccessResponse>;
