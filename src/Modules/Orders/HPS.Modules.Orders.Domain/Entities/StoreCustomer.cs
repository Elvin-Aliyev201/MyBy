using System.Text.Encodings.Web;
using System.Text.Json;
using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Orders.Domain.Entities;

public sealed class StoreCustomer : AggregateRoot, IAuditableEntity
{
    private const int MaxTagsJsonLength = 1000;

    private static readonly JsonSerializerOptions CrmTagsJsonOptions = new()
    {
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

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
        string sessionToken,
        DateTime sessionTokenExpiresAtUtc)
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
        SessionTokenExpiresAtUtc = sessionTokenExpiresAtUtc;
        TagsJson = "[]";
    }

    public Guid TenantId { get; private set; }
    public string FullName { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public string NormalizedEmail { get; private set; } = string.Empty;
    public string Phone { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public string? DefaultAddress { get; private set; }
    public string TagsJson { get; private set; } = "[]";
    public string? AdminNotes { get; private set; }
    public string SessionToken { get; private set; } = string.Empty;
    public DateTime SessionTokenExpiresAtUtc { get; private set; }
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
        string sessionTokenHash,
        DateTime sessionTokenExpiresAtUtc)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(fullName);
        ArgumentException.ThrowIfNullOrWhiteSpace(email);
        ArgumentException.ThrowIfNullOrWhiteSpace(phone);
        ArgumentException.ThrowIfNullOrWhiteSpace(passwordHash);
        ArgumentException.ThrowIfNullOrWhiteSpace(sessionTokenHash);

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
            sessionTokenHash.Trim(),
            sessionTokenExpiresAtUtc);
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

    public void RotateSessionToken(string tokenHash, DateTime expiresAtUtc)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(tokenHash);
        SessionToken = tokenHash.Trim();
        SessionTokenExpiresAtUtc = expiresAtUtc;
    }

    public void RevokeSession()
    {
        SessionToken = string.Empty;
        SessionTokenExpiresAtUtc = DateTime.SpecifyKind(DateTime.MinValue, DateTimeKind.Utc);
    }

    public void UpdateCrmProfile(IReadOnlyCollection<string> tags, string? adminNotes)
    {
        ArgumentNullException.ThrowIfNull(tags);

        var cleanedTags = tags
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .Select(t => t.Trim())
            .Where(t => t.Length <= 40)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(20)
            .ToList();

        var serializedTags = JsonSerializer.Serialize(cleanedTags, CrmTagsJsonOptions);
        while (serializedTags.Length > MaxTagsJsonLength && cleanedTags.Count > 0)
        {
            cleanedTags.RemoveAt(cleanedTags.Count - 1);
            serializedTags = JsonSerializer.Serialize(cleanedTags, CrmTagsJsonOptions);
        }

        TagsJson = serializedTags;
        AdminNotes = string.IsNullOrWhiteSpace(adminNotes)
            ? null
            : adminNotes.Trim().Length > 2000
                ? adminNotes.Trim()[..2000]
                : adminNotes.Trim();
    }

    public IReadOnlyList<string> GetTags()
    {
        if (string.IsNullOrWhiteSpace(TagsJson))
        {
            return [];
        }

        try
        {
            return JsonSerializer.Deserialize<string[]>(TagsJson) ?? [];
        }
        catch (JsonException)
        {
            return [];
        }
    }
}
