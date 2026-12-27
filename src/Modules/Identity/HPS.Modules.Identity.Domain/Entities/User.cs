using HPS.BuildingBlocks.Domain.Primitives;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Identity.Domain.Enums;
using HPS.Modules.Identity.Domain.Errors;

namespace HPS.Modules.Identity.Domain.Entities;

public sealed class User : AggregateRoot, IAuditableEntity
{
    private readonly List<ExternalLogin> _externalLogins = [];
    private readonly List<RefreshToken> _refreshTokens = [];

    private User()
    {
    }

    private User(
        Guid id,
        string email,
        string passwordHash,
        string fullName,
        AuthProvider primaryProvider,
        Guid? defaultTenantId)
        : base(id)
    {
        Email = email.Trim().ToLowerInvariant();
        NormalizedEmail = email.Trim().ToUpperInvariant();
        PasswordHash = passwordHash;
        FullName = fullName.Trim();
        Status = UserStatus.Active;
        PlatformRole = PlatformRole.User;
        PrimaryProvider = primaryProvider;
        DefaultTenantId = defaultTenantId;
    }

    public string Email { get; private set; } = string.Empty;
    public string NormalizedEmail { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public string FullName { get; private set; } = string.Empty;
    public string? AvatarUrl { get; private set; }
    public UserStatus Status { get; private set; }
    public PlatformRole PlatformRole { get; private set; } = PlatformRole.User;
    public AuthProvider PrimaryProvider { get; private set; }
    public Guid? DefaultTenantId { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public IReadOnlyCollection<ExternalLogin> ExternalLogins => _externalLogins.AsReadOnly();
    public IReadOnlyCollection<RefreshToken> RefreshTokens => _refreshTokens.AsReadOnly();

    public bool IsActive => Status == UserStatus.Active;
    public bool IsSuperAdmin => PlatformRole == PlatformRole.SuperAdmin;

    public static User CreateLocal(
        string email,
        string passwordHash,
        string fullName,
        Guid? defaultTenantId = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(email);
        ArgumentException.ThrowIfNullOrWhiteSpace(passwordHash);
        ArgumentException.ThrowIfNullOrWhiteSpace(fullName);

        return new User(
            Guid.NewGuid(),
            email,
            passwordHash,
            fullName,
            AuthProvider.Local,
            defaultTenantId);
    }

    public static User CreateExternal(
        string email,
        string fullName,
        AuthProvider provider,
        string providerKey,
        DateTime linkedAtUtc,
        Guid? defaultTenantId = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(email);
        ArgumentException.ThrowIfNullOrWhiteSpace(fullName);
        ArgumentException.ThrowIfNullOrWhiteSpace(providerKey);

        if (provider == AuthProvider.Local)
        {
            throw new ArgumentException("External user cannot use Local auth provider.", nameof(provider));
        }

        var user = new User(
            Guid.NewGuid(),
            email,
            string.Empty,
            fullName,
            provider,
            defaultTenantId);

        user._externalLogins.Add(ExternalLogin.Create(user.Id, provider, providerKey, email, linkedAtUtc));
        return user;
    }

    public Result LinkExternalLogin(
        AuthProvider provider,
        string providerKey,
        string email,
        DateTime linkedAtUtc)
    {
        if (provider == AuthProvider.Local)
        {
            return IdentityErrors.ExternalProviderNotSupported;
        }

        var alreadyLinked = _externalLogins.Any(x => x.Provider == provider);
        if (alreadyLinked)
        {
            return IdentityErrors.ExternalLoginAlreadyLinked;
        }

        _externalLogins.Add(ExternalLogin.Create(Id, provider, providerKey, email, linkedAtUtc));
        return Result.Success();
    }

    public RefreshToken IssueRefreshToken(
        string tokenHash,
        DateTime expiresAtUtc,
        DateTime createdAtUtc,
        string? createdByIp = null)
    {
        var refreshToken = RefreshToken.Create(Id, tokenHash, expiresAtUtc, createdAtUtc, createdByIp);
        _refreshTokens.Add(refreshToken);
        return refreshToken;
    }

    public RefreshToken RotateRefreshToken(
        RefreshToken existingToken,
        string newTokenHash,
        DateTime newExpiresAtUtc,
        DateTime utcNow,
        string? ipAddress = null)
    {
        ArgumentNullException.ThrowIfNull(existingToken);

        if (existingToken.UserId != Id)
        {
            throw new InvalidOperationException("Refresh token does not belong to this user.");
        }

        existingToken.Revoke(utcNow, ipAddress, newTokenHash);
        return IssueRefreshToken(newTokenHash, newExpiresAtUtc, utcNow, ipAddress);
    }

    public void Suspend()
    {
        Status = UserStatus.Suspended;
    }

    public void Activate()
    {
        Status = UserStatus.Active;
    }

    public void ChangePlatformRole(PlatformRole role)
    {
        PlatformRole = role;
    }

    public void AssignDefaultTenant(Guid tenantId)
    {
        DefaultTenantId = tenantId;
    }

    public Result UpdateProfile(string fullName, string? avatarUrl)
    {
        if (!string.IsNullOrWhiteSpace(fullName))
        {
            FullName = fullName.Trim();
        }

        AvatarUrl = string.IsNullOrWhiteSpace(avatarUrl) ? null : avatarUrl.Trim();
        return Result.Success();
    }

    public void ChangePassword(string newPasswordHash)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(newPasswordHash);
        PasswordHash = newPasswordHash;
    }
}
