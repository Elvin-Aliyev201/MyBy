using System.Diagnostics;
using HPS.Api.Services;

namespace HPS.Api.Middlewares;

public sealed class RequestLoggingMiddleware(
    RequestDelegate next,
    ILogger<RequestLoggingMiddleware> logger,
    PilotTelemetryService telemetry)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var startTimestamp = Stopwatch.GetTimestamp();
        var statusCode = StatusCodes.Status500InternalServerError;
        var path = context.Request.Path.Value ?? string.Empty;

        try
        {
            await next(context);
            statusCode = context.Response.StatusCode;
        }
        finally
        {
            var elapsedMs = Stopwatch.GetElapsedTime(startTimestamp).TotalMilliseconds;
            telemetry.RecordHttpEvent(context.Request.Method, path, statusCode, elapsedMs);
            logger.LogInformation(
                "HTTP {Method} {Path} responded {StatusCode} in {ElapsedMs:0.00} ms",
                context.Request.Method,
                path,
                statusCode,
                elapsedMs);
        }
    }
}
