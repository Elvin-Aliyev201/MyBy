using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record GetTenantConfigVersionsQuery(Guid TenantId) : IQuery<IReadOnlyList<StoreConfigVersionResponse>>;
