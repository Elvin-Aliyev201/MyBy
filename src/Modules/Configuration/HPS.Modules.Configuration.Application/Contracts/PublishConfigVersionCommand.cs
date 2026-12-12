using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record PublishConfigVersionCommand(Guid TenantId, Guid VersionId) : ICommand<StoreConfigVersionResponse>;
