namespace HPS.Modules.Identity.Presentation.Requests;

public sealed record RegisterRequest(
    string Email,
    string Password,
    string FullName,
    Guid? DefaultTenantId = null);
