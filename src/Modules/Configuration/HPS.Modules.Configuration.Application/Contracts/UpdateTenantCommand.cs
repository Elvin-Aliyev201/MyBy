using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record UpdateTenantCommand(
    Guid TenantId,
    string Name,
    string? LogoUrl = null,
    string? FaviconUrl = null) : ICommand<TenantResponse>;
