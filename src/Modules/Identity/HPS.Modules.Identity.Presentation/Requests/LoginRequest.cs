namespace HPS.Modules.Identity.Presentation.Requests;

public sealed record LoginRequest(
    string Email,
    string Password);
