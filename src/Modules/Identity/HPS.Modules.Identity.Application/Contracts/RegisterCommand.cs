using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Identity.Application.Contracts;

public sealed record RegisterCommand(
    string Email,
    string Password,
    string FullName,
    Guid? DefaultTenantId = null,
    string? IpAddress = null) : ICommand<AuthResponse>;
