using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record ValidateConfigVersionCommand(Guid TenantId, Guid VersionId) : ICommand<StoreConfigVersionResponse>;
