using System.Diagnostics;
using System.Text;
using System.Text.Json;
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
            var (statusCode, title, fallbackDetail) = ResolveErrorResponse(exception);

            if (statusCode >= StatusCodes.Status500InternalServerError)
            {
                logger.LogError(
                    exception,
                    "Unhandled exception processing {Method} {Path}",
                    context.Request.Method,
                    context.Request.Path.Value ?? string.Empty);
            }
            else
            {
                logger.LogWarning(
                    exception,
                    "Request error ({StatusCode}) processing {Method} {Path}",
                    statusCode,
                    context.Request.Method,
                    context.Request.Path.Value ?? string.Empty);
            }

            if (context.Response.HasStarted)
            {
                throw;
            }

            await WriteProblemDetailsAsync(
                context,
                problemDetailsFactory,
                exception,
                statusCode,
                title,
                fallbackDetail);
        }
    }

    private async Task WriteProblemDetailsAsync(
        HttpContext context,
        ProblemDetailsFactory problemDetailsFactory,
        Exception exception,
        int statusCode,
        string title,
        string fallbackDetail)
    {
        var correlationId = context.Response.Headers[IdentityHttpConstants.CorrelationIdHeader].FirstOrDefault();

        context.Response.Clear();
        context.Response.StatusCode = statusCode;
        context.Response.ContentType = ProblemContentType;

        if (!string.IsNullOrWhiteSpace(correlationId))
        {
            context.Response.Headers[IdentityHttpConstants.CorrelationIdHeader] = correlationId;
        }

        var detail = environment.IsDevelopment()
            ? exception.Message
            : fallbackDetail;

        var problemDetails = problemDetailsFactory.CreateProblemDetails(
            context,
            statusCode: statusCode,
            title: title,
            detail: detail,
            instance: context.Request.Path);

        problemDetails.Extensions[TraceIdExtensionKey] = Activity.Current?.Id ?? context.TraceIdentifier;

        await context.Response.WriteAsJsonAsync(
            problemDetails,
            options: null,
            contentType: ProblemContentType,
            cancellationToken: context.RequestAborted);
    }

    private static (int StatusCode, string Title, string FallbackDetail) ResolveErrorResponse(Exception exception) =>
        exception switch
        {
            JsonException => (
                StatusCodes.Status400BadRequest,
                "Bad Request",
                "The request body contains invalid JSON."),
            DecoderFallbackException => (
                StatusCodes.Status400BadRequest,
                "Bad Request",
                "The request body contains invalid UTF-8 encoding."),
            BadHttpRequestException badHttp => (
                badHttp.StatusCode,
                badHttp.StatusCode == StatusCodes.Status400BadRequest ? "Bad Request" : "Invalid Request",
                "The request could not be processed."),
            InvalidOperationException invalidOp when IsInvalidUtf8JsonException(invalidOp) => (
                StatusCodes.Status400BadRequest,
                "Bad Request",
                "The request body contains invalid UTF-8 JSON."),
            _ => (
                StatusCodes.Status500InternalServerError,
                "Internal Server Error",
                "An unexpected error occurred while processing your request.")
        };

    private static bool IsInvalidUtf8JsonException(InvalidOperationException exception) =>
        exception.InnerException is JsonException or DecoderFallbackException ||
        exception.Message.Contains("UTF-8", StringComparison.OrdinalIgnoreCase);
}
