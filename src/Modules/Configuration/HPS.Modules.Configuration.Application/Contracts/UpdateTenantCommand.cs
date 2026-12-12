using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record UpdateTenantCommand(Guid TenantId, string Name) : ICommand<TenantResponse>;
