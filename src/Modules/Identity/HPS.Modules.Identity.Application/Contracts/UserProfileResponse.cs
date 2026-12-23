using HPS.Modules.Identity.Domain.Enums;

namespace HPS.Modules.Identity.Application.Contracts;

public sealed record UserProfileResponse(
    Guid UserId,
    string Email,
    string FullName,
    UserStatus Status,
    AuthProvider PrimaryProvider,
    Guid? DefaultTenantId,
    DateTime CreatedAtUtc,
    string? AvatarUrl = null,
    PlatformRole PlatformRole = PlatformRole.User);
