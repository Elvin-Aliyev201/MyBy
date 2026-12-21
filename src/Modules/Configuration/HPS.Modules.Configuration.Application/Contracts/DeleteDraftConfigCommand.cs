using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record DeleteDraftConfigCommand(Guid TenantId, Guid VersionId) : ICommand;
