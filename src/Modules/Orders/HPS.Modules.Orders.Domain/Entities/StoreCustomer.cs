using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Orders.Domain.Entities;

public sealed class StoreCustomer : AggregateRoot, IAuditableEntity
{
    private StoreCustomer()
    {
    }

    private StoreCustomer(
        Guid id,
        Guid tenantId,
        string fullName,
        string email,
        string normalizedEmail,
        string phone,
        string passwordHash,
        string? defaultAddress,
        string sessionToken)
        : base(id)
    {
        TenantId = tenantId;
        FullName = fullName;
        Email = email;
        NormalizedEmail = normalizedEmail;
        Phone = phone;
        PasswordHash = passwordHash;
        DefaultAddress = defaultAddress;
        SessionToken = sessionToken;
    }

    public Guid TenantId { get; private set; }
    public string FullName { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string NormalizedEmail { get; private set; } = string.Empty;
    public string Phone { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public string? DefaultAddress { get; private set; }
    public string SessionToken { get; private set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static string NormalizeEmail(string email)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(email);
        return email.Trim().ToUpperInvariant();
    }

    public static StoreCustomer Create(
        Guid tenantId,
        string fullName,
        string email,
        string phone,
        string passwordHash,
        string? defaultAddress,
        string sessionToken)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(fullName);
        ArgumentException.ThrowIfNullOrWhiteSpace(email);
        ArgumentException.ThrowIfNullOrWhiteSpace(phone);
        ArgumentException.ThrowIfNullOrWhiteSpace(passwordHash);
        ArgumentException.ThrowIfNullOrWhiteSpace(sessionToken);

        var normalizedEmail = NormalizeEmail(email);
        var formattedEmail = email.Trim().ToLowerInvariant();
        var formattedAddress = string.IsNullOrWhiteSpace(defaultAddress)
            ? null
            : defaultAddress.Trim();

        return new StoreCustomer(
            Guid.NewGuid(),
            tenantId,
            fullName.Trim(),
            formattedEmail,
            normalizedEmail,
            phone.Trim(),
            passwordHash,
            formattedAddress,
            sessionToken.Trim());
    }

    public void UpdateProfile(string fullName, string phone, string? defaultAddress)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(fullName);
        ArgumentException.ThrowIfNullOrWhiteSpace(phone);

        FullName = fullName.Trim();
        Phone = phone.Trim();
        DefaultAddress = string.IsNullOrWhiteSpace(defaultAddress)
            ? null
            : defaultAddress.Trim();
    }

    public void RotateSessionToken(string sessionToken)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(sessionToken);
        SessionToken = sessionToken.Trim();
    }
}
