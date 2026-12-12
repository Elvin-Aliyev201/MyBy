using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Identity.Application.Contracts;

public sealed record RefreshTokenCommand(
    string RefreshToken,
    string? IpAddress = null) : ICommand<AuthResponse>;
