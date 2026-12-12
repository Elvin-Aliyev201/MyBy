namespace HPS.Modules.Identity.Application.Abstractions;

public sealed record TokenPair(
    string AccessToken,
    DateTime AccessTokenExpiresAtUtc,
    string RefreshToken,
    string RefreshTokenHash,
    DateTime RefreshTokenExpiresAtUtc);
