using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record CloneConfigVersionCommand(Guid TenantId, Guid VersionId) : ICommand<StoreConfigVersionResponse>;
