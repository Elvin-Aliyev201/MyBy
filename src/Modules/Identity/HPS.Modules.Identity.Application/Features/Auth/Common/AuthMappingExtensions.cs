using HPS.Modules.Identity.Application.Abstractions;
using HPS.Modules.Identity.Application.Contracts;
using HPS.Modules.Identity.Domain.Entities;

namespace HPS.Modules.Identity.Application.Features.Auth.Common;

internal static class AuthMappingExtensions
{
    public static AuthResponse ToAuthResponse(this User user, TokenPair tokenPair)
    {
        return new AuthResponse(
            user.Id,
            user.Email,
            user.FullName,
            tokenPair.AccessToken,
            tokenPair.AccessTokenExpiresAtUtc,
            tokenPair.RefreshToken,
            tokenPair.RefreshTokenExpiresAtUtc,
            user.AvatarUrl,
            user.PlatformRole);
    }

    public static UserProfileResponse ToUserProfileResponse(this User user)
    {
        return new UserProfileResponse(
            user.Id,
            user.Email,
            user.FullName,
            user.Status,
            user.PrimaryProvider,
            user.DefaultTenantId,
            user.CreatedAtUtc,
            user.AvatarUrl,
            user.PlatformRole);
    }
}
