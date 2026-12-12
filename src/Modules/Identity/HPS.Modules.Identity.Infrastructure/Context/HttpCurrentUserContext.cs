using System.Security.Claims;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.Modules.Identity.Infrastructure.Constants;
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

    public Guid? TenantId
    {
        get
        {
            var claimTenantId = TryParseGuidClaim(IdentityClaimTypes.TenantId);
            if (claimTenantId.HasValue)
            {
                return claimTenantId;
            }

            var items = httpContextAccessor.HttpContext?.Items;
            if (items is not null && items.TryGetValue(IdentityHttpConstants.TenantIdItemKey, out var value) && value is Guid tenantId)
            {
                return tenantId;
            }

            return null;
        }
    }

    private string? FindClaimValue(string claimType) =>
        httpContextAccessor.HttpContext?.User.FindFirst(claimType)?.Value;

    private Guid? TryParseGuidClaim(string claimType)
    {
        var value = FindClaimValue(claimType);
        return Guid.TryParse(value, out var parsed) ? parsed : null;
    }
}
