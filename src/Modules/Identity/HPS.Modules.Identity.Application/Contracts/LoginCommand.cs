using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Identity.Application.Contracts;

public sealed record LoginCommand(
    string Email,
    string Password,
    string? IpAddress = null) : ICommand<AuthResponse>;
