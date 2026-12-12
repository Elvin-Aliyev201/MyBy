using HPS.BuildingBlocks.Application.Abstractions;
using HPS.Modules.Identity.Infrastructure.Constants;
using HPS.Modules.Identity.Infrastructure.Security;
using Microsoft.AspNetCore.Http;

namespace HPS.Modules.Identity.Infrastructure.Context;

internal sealed class HttpTenantContext(IHttpContextAccessor httpContextAccessor) : ITenantContext
{
    public Guid? TenantId
    {
        get
        {
            var httpContext = httpContextAccessor.HttpContext;
            if (httpContext is null)
            {
                return null;
            }

            if (httpContext.Items.TryGetValue(IdentityHttpConstants.TenantIdItemKey, out var itemValue) && itemValue is Guid itemTenantId)
            {
                return itemTenantId;
            }

            if (httpContext.Request.Headers.TryGetValue(IdentityHttpConstants.TenantIdHeader, out var headerValues)
                && Guid.TryParse(headerValues.FirstOrDefault(), out var headerTenantId))
            {
                return headerTenantId;
            }

            var claimValue = httpContext.User.FindFirst(IdentityClaimTypes.TenantId)?.Value;
            return Guid.TryParse(claimValue, out var claimTenantId) ? claimTenantId : null;
        }
    }

    public string? TenantSlug
    {
        get
        {
            var httpContext = httpContextAccessor.HttpContext;
            if (httpContext is null)
            {
                return null;
            }

            if (httpContext.Items.TryGetValue(IdentityHttpConstants.TenantSlugItemKey, out var itemValue) && itemValue is string itemSlug)
            {
                return itemSlug;
            }

            if (httpContext.Request.Headers.TryGetValue(IdentityHttpConstants.TenantSlugHeader, out var headerValues))
            {
                var headerSlug = headerValues.FirstOrDefault()?.Trim();
                return string.IsNullOrWhiteSpace(headerSlug) ? null : headerSlug;
            }

            return null;
        }
    }

    public bool HasTenant => TenantId.HasValue || !string.IsNullOrWhiteSpace(TenantSlug);
}
