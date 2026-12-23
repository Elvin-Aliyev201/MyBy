namespace HPS.Modules.Orders.Presentation.Requests;

public sealed record RegisterStoreCustomerRequest(
    string FullName,
    string Email,
    string Phone,
    string Password,
    string? DefaultAddress);

public sealed record LoginStoreCustomerRequest(
    string Email,
    string Password);

public sealed record UpdateStoreCustomerMeRequest(
    string FullName,
    string Phone,
    string? DefaultAddress);

public sealed record UpdateCustomerCrmRequest(
    IReadOnlyList<string>? Tags,
    string? AdminNotes);
