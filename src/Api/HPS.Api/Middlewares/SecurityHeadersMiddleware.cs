namespace HPS.Api.Middlewares;

public sealed class SecurityHeadersMiddleware(RequestDelegate next)
{
    private const string ContentTypeOptionsHeader = "X-Content-Type-Options";
    private const string ContentTypeOptionsValue = "nosniff";
    private const string FrameOptionsHeader = "X-Frame-Options";
    private const string FrameOptionsValue = "DENY";
    private const string ReferrerPolicyHeader = "Referrer-Policy";
    private const string ReferrerPolicyValue = "strict-origin-when-cross-origin";
    private const string PermissionsPolicyHeader = "Permissions-Policy";
    private const string PermissionsPolicyValue = "camera=(), microphone=(), geolocation=()";

    public Task InvokeAsync(HttpContext context)
    {
        context.Response.OnStarting(static state =>
        {
            var httpContext = (HttpContext)state;
            var headers = httpContext.Response.Headers;
            headers.TryAdd(ContentTypeOptionsHeader, ContentTypeOptionsValue);
            headers.TryAdd(FrameOptionsHeader, FrameOptionsValue);
            headers.TryAdd(ReferrerPolicyHeader, ReferrerPolicyValue);
            headers.TryAdd(PermissionsPolicyHeader, PermissionsPolicyValue);
            return Task.CompletedTask;
        }, context);

        return next(context);
    }
}
