using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record GetMyTenantsQuery : IQuery<IReadOnlyList<TenantResponse>>;
