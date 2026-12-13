using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record GetActiveTenantConfigQuery(Guid TenantId) : IQuery<StoreConfigVersionResponse>;
