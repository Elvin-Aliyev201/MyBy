using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Identity.Domain.Errors;

public static class IdentityErrors
{
    public static readonly Error EmailAlreadyExists = Error.Conflict(
        "Identity.EmailAlreadyExists",
        "An account with this email address already exists.");

    public static readonly Error InvalidCredentials = Error.Unauthorized(
        "Identity.InvalidCredentials",
        "The provided email or password is invalid.");

    public static readonly Error UserSuspended = Error.Forbidden(
        "Identity.UserSuspended",
        "This user account is suspended.");

    public static readonly Error UserNotFound = Error.NotFound(
        "Identity.UserNotFound",
        "The requested user was not found.");

    public static readonly Error InvalidRefreshToken = Error.Unauthorized(
        "Identity.InvalidRefreshToken",
        "The refresh token is invalid.");

    public static readonly Error RefreshTokenExpired = Error.Unauthorized(
        "Identity.RefreshTokenExpired",
        "The refresh token has expired.");

    public static readonly Error RefreshTokenRevoked = Error.Unauthorized(
        "Identity.RefreshTokenRevoked",
        "The refresh token has been revoked.");

    public static readonly Error ExternalProviderNotSupported = Error.Validation(
        "Identity.ExternalProviderNotSupported",
        "The specified external authentication provider is not supported.");

    public static readonly Error ExternalLoginAlreadyLinked = Error.Conflict(
        "Identity.ExternalLoginAlreadyLinked",
        "This external login provider is already linked to the user.");
}
