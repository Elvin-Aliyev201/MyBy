using HPS.Modules.Identity.Domain.Enums;

namespace HPS.Modules.Identity.Application.Contracts;

public sealed record AuthResponse(
    Guid UserId,
    string Email,
    string FullName,
    string AccessToken,
    DateTime AccessTokenExpiresAtUtc,
    string RefreshToken,
    DateTime RefreshTokenExpiresAtUtc,
    string? AvatarUrl = null,
    PlatformRole PlatformRole = PlatformRole.User);
