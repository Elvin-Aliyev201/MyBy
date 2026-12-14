using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Identity.Application.Contracts;

public sealed record UpdateProfileCommand(
    Guid UserId,
    string FullName,
    string? AvatarUrl) : ICommand<UserProfileResponse>;
