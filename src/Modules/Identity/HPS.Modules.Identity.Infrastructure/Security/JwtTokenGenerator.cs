using System.Buffers.Text;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.Modules.Identity.Application.Abstractions;
using HPS.Modules.Identity.Domain.Entities;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace HPS.Modules.Identity.Infrastructure.Security;

internal sealed class JwtTokenGenerator(
    IOptions<JwtOptions> options,
    IDateTimeProvider dateTimeProvider) : IJwtTokenGenerator
{
    private const int RefreshTokenByteLength = 64;
    private readonly JwtOptions _jwtOptions = options.Value;
    private readonly JwtSecurityTokenHandler _tokenHandler = new();

    public TokenPair GenerateTokenPair(User user)
    {
        ArgumentNullException.ThrowIfNull(user);

        var utcNow = dateTimeProvider.UtcNow;
        var accessTokenExpiresAtUtc = utcNow.AddMinutes(_jwtOptions.AccessTokenExpirationMinutes);
        var refreshTokenExpiresAtUtc = utcNow.AddDays(_jwtOptions.RefreshTokenExpirationDays);

        var claims = BuildClaims(user);
        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwtOptions.SigningKey));
        var signingCredentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _jwtOptions.Issuer,
            audience: _jwtOptions.Audience,
            claims: claims,
            notBefore: utcNow,
            expires: accessTokenExpiresAtUtc,
            signingCredentials: signingCredentials);

        var accessToken = _tokenHandler.WriteToken(token);
        var refreshToken = GenerateRawRefreshToken();
        var refreshTokenHash = HashToken(refreshToken);

        return new TokenPair(
            accessToken,
            accessTokenExpiresAtUtc,
            refreshToken,
            refreshTokenHash,
            refreshTokenExpiresAtUtc);
    }

    public string HashToken(string rawToken)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(rawToken);
        var bytes = Encoding.UTF8.GetBytes(rawToken);
        var hash = SHA256.HashData(bytes);
        return Convert.ToHexStringLower(hash);
    }

    private static List<Claim> BuildClaims(User user)
    {
        var claims = new List<Claim>(6)
        {
            new(IdentityClaimTypes.Subject, user.Id.ToString()),
            new(IdentityClaimTypes.Email, user.Email),
            new(IdentityClaimTypes.Name, user.FullName),
            new(IdentityClaimTypes.JwtId, Guid.NewGuid().ToString()),
            new(IdentityClaimTypes.Role, user.PlatformRole.ToString())
        };

        if (user.DefaultTenantId.HasValue)
        {
            claims.Add(new Claim(IdentityClaimTypes.TenantId, user.DefaultTenantId.Value.ToString()));
        }

        return claims;
    }

    private static string GenerateRawRefreshToken()
    {
        Span<byte> randomBytes = stackalloc byte[RefreshTokenByteLength];
        RandomNumberGenerator.Fill(randomBytes);
        return Base64Url.EncodeToString(randomBytes);
    }
}
