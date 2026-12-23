namespace HPS.Modules.Identity.Presentation.Requests;

public sealed record UpdateProfileRequest(
    string FullName,
    string? AvatarUrl);
