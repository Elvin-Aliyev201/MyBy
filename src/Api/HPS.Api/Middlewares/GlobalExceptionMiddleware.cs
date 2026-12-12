using System.Diagnostics;
using HPS.Modules.Identity.Infrastructure.Constants;
using Microsoft.AspNetCore.Mvc.Infrastructure;

namespace HPS.Api.Middlewares;

public sealed class GlobalExceptionMiddleware(
    RequestDelegate next,
    ILogger<GlobalExceptionMiddleware> logger,
    IHostEnvironment environment)
{
    private const string ProblemContentType = "application/problem+json";
    private const string TraceIdExtensionKey = "traceId";

    public async Task InvokeAsync(HttpContext context, ProblemDetailsFactory problemDetailsFactory)
    {
        try
        {
            await next(context);
        }
        catch (Exception exception)
        {
            logger.LogError(
                exception,
                "Unhandled exception processing {Method} {Path}",
                context.Request.Method,
                context.Request.Path.Value ?? string.Empty);

            if (context.Response.HasStarted)
            {
                throw;
            }

            await WriteProblemDetailsAsync(context, problemDetailsFactory, exception);
        }
    }

    private async Task WriteProblemDetailsAsync(
        HttpContext context,
        ProblemDetailsFactory problemDetailsFactory,
        Exception exception)
    {
        var correlationId = context.Response.Headers[IdentityHttpConstants.CorrelationIdHeader].FirstOrDefault();

        context.Response.Clear();
        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        context.Response.ContentType = ProblemContentType;

        if (!string.IsNullOrWhiteSpace(correlationId))
        {
            context.Response.Headers[IdentityHttpConstants.CorrelationIdHeader] = correlationId;
        }

        var detail = environment.IsDevelopment()
            ? exception.Message
            : "An unexpected error occurred while processing your request.";

        var problemDetails = problemDetailsFactory.CreateProblemDetails(
            context,
            statusCode: StatusCodes.Status500InternalServerError,
            title: "Internal Server Error",
            detail: detail,
            instance: context.Request.Path);

        problemDetails.Extensions[TraceIdExtensionKey] = Activity.Current?.Id ?? context.TraceIdentifier;

        await context.Response.WriteAsJsonAsync(
            problemDetails,
            options: null,
            contentType: ProblemContentType,
            cancellationToken: context.RequestAborted);
    }
}
