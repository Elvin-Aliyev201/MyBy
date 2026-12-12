using System.Security.Claims;
using HPS.BuildingBlocks.Application.Abstractions;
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

    private string? FindClaimValue(string claimType) =>
        httpContextAccessor.HttpContext?.User.FindFirst(claimType)?.Value;

    private Guid? TryParseGuidClaim(string claimType)
    {
        var value = FindClaimValue(claimType);
        return Guid.TryParse(value, out var parsed) ? parsed : null;
    }
}
