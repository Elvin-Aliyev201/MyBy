using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record UpsertDraftConfigCommand(Guid TenantId, string ConfigJson) : ICommand<StoreConfigVersionResponse>;
