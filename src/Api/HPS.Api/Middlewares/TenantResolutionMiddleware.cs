using HPS.Modules.Identity.Infrastructure.Constants;
using HPS.Modules.Identity.Infrastructure.Security;

namespace HPS.Api.Middlewares;

public sealed class TenantResolutionMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var tenantId = ResolveTenantId(context);
        if (tenantId.HasValue)
        {
            context.Items[IdentityHttpConstants.TenantIdItemKey] = tenantId.Value;
        }

        if (context.Request.Headers.TryGetValue(IdentityHttpConstants.TenantSlugHeader, out var slugValues))
        {
            var slug = slugValues.FirstOrDefault()?.Trim();
            if (!string.IsNullOrWhiteSpace(slug))
            {
                context.Items[IdentityHttpConstants.TenantSlugItemKey] = slug;
            }
        }

        await next(context);
    }

    private static Guid? ResolveTenantId(HttpContext context)
    {
        if (context.Request.Headers.TryGetValue(IdentityHttpConstants.TenantIdHeader, out var headerValues)
            && Guid.TryParse(headerValues.FirstOrDefault(), out var headerTenantId))
        {
            return headerTenantId;
        }

        var claimValue = context.User.FindFirst(IdentityClaimTypes.TenantId)?.Value;
        return Guid.TryParse(claimValue, out var claimTenantId) ? claimTenantId : null;
    }
}
