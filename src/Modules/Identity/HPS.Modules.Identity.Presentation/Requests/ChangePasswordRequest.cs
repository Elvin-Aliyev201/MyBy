namespace HPS.Modules.Identity.Presentation.Requests;

public sealed record ChangePasswordRequest(
    string CurrentPassword,
    string NewPassword);
