using HPS.BuildingBlocks.Domain.Primitives;
using HPS.Modules.Identity.Domain.Enums;

namespace HPS.Modules.Identity.Domain.Entities;

public sealed class ExternalLogin : Entity
{
    private ExternalLogin()
    {
    }

    private ExternalLogin(
        Guid id,
        Guid userId,
        AuthProvider provider,
        string providerKey,
        string email,
        DateTime linkedAtUtc)
        : base(id)
    {
        UserId = userId;
        Provider = provider;
        ProviderKey = providerKey;
        Email = email;
        LinkedAtUtc = linkedAtUtc;
    }

    public Guid UserId { get; private set; }
    public AuthProvider Provider { get; private set; }
    public string ProviderKey { get; private set; } = string.Empty;
    public string Email { get; private set; } = string.Empty;
    public DateTime LinkedAtUtc { get; private set; }

    public static ExternalLogin Create(
        Guid userId,
        AuthProvider provider,
        string providerKey,
        string email,
        DateTime linkedAtUtc)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(providerKey);
        ArgumentException.ThrowIfNullOrWhiteSpace(email);

        return new ExternalLogin(
            Guid.NewGuid(),
            userId,
            provider,
            providerKey.Trim(),
            email.Trim().ToLowerInvariant(),
            linkedAtUtc);
    }
}
