using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Configuration.Application.Features.Common;

internal static class ConfigurationApplicationConstants
{
    public const string SlugPattern = "^[a-z0-9]+(?:-[a-z0-9]+)*$";
    public const int SlugMinLength = 3;
    public const int SlugMaxLength = 64;
    public const int NameMinLength = 2;
    public const int NameMaxLength = 120;

    public static readonly Error UnauthorizedError = Error.Unauthorized(
        "Configuration.Unauthorized",
        "Authentication is required to perform this action.");
}
