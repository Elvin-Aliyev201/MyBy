using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record CreateTenantCommand(string Slug, string Name) : ICommand<TenantResponse>;
