using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Identity.Application.Contracts;

public sealed record RevokeTokenCommand(
    string RefreshToken,
    string? IpAddress = null) : ICommand;
