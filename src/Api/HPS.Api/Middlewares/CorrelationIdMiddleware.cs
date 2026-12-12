using HPS.Modules.Identity.Infrastructure.Constants;

namespace HPS.Api.Middlewares;

public sealed class CorrelationIdMiddleware(
    RequestDelegate next,
    ILogger<CorrelationIdMiddleware> logger)
{
    private const string CorrelationIdScopeKey = "CorrelationId";

    public async Task InvokeAsync(HttpContext context)
    {
        var correlationId = ResolveCorrelationId(context);
        context.TraceIdentifier = correlationId;
        context.Response.Headers[IdentityHttpConstants.CorrelationIdHeader] = correlationId;

        using (logger.BeginScope(new Dictionary<string, object> { [CorrelationIdScopeKey] = correlationId }))
        {
            await next(context);
        }
    }

    private static string ResolveCorrelationId(HttpContext context)
    {
        if (context.Request.Headers.TryGetValue(IdentityHttpConstants.CorrelationIdHeader, out var values))
        {
            var headerValue = values.FirstOrDefault()?.Trim();
            if (!string.IsNullOrWhiteSpace(headerValue))
            {
                return headerValue;
            }
        }

        return Guid.NewGuid().ToString("N");
    }
}
