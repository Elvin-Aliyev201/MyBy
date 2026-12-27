using System.Security.Claims;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.Modules.Identity.Infrastructure.Security;
using Microsoft.AspNetCore.Http;

namespace HPS.Modules.Identity.Infrastructure.Context;

internal sealed class HttpCurrentUserContext(IHttpContextAccessor httpContextAccessor) : ICurrentUserContext
{
    public bool IsAuthenticated =>
        httpContextAccessor.HttpContext?.User.Identity?.IsAuthenticated ?? false;

    public Guid? UserId =>
        TryParseGuidClaim(IdentityClaimTypes.Subject)
        ?? TryParseGuidClaim(ClaimTypes.NameIdentifier);

    public string? Email =>
        FindClaimValue(IdentityClaimTypes.Email)
        ?? FindClaimValue(ClaimTypes.Email);

    public Guid? TenantId =>
        TryParseGuidClaim(IdentityClaimTypes.TenantId);

    public string? PlatformRole =>
        FindClaimValue(IdentityClaimTypes.Role)
        ?? FindClaimValue(ClaimTypes.Role);

    public bool IsSuperAdmin =>
        string.Equals(PlatformRole, PlatformPolicies.SuperAdminRole, StringComparison.OrdinalIgnoreCase);

    private string? FindClaimValue(string claimType) =>
        httpContextAccessor.HttpContext?.User.FindFirst(claimType)?.Value;

    private Guid? TryParseGuidClaim(string claimType)
    {
        var value = FindClaimValue(claimType);
        return Guid.TryParse(value, out var parsed) ? parsed : null;
    }
}
