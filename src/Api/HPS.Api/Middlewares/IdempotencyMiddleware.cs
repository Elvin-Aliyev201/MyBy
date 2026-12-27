using System.Security.Cryptography;
using System.Text;
using HPS.BuildingBlocks.Application.Caching;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Api.Middlewares;

public sealed class IdempotencyMiddleware(RequestDelegate next)
{
    private const string IdempotencyKeyHeader = "Idempotency-Key";
    private const string ReplayedHeader = "X-Idempotency-Replayed";
    private const string ReplayedHeaderValue = "true";
    private const string ProblemContentType = "application/problem+json";
    private const string DefaultJsonContentType = "application/json";
    private const string KeyConflictCode = "Idempotency.KeyConflict";
    private const string RequestInProgressCode = "Idempotency.RequestInProgress";
    private const int MaxKeyLength = 128;

    private static readonly TimeSpan LockTtl = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan ReplayTtl = TimeSpan.FromHours(24);
    private static readonly string[] ProtectedPathSegments =
    [
        "/cart/checkout",
        "/payments/record",
        "/webhooks/payments"
    ];

    public async Task InvokeAsync(HttpContext context, IIdempotencyStore idempotencyStore)
    {
        if (!ShouldProcess(context, out var idempotencyKey))
        {
            await next(context);
            return;
        }

        var requestHash = await ComputeRequestHashAsync(context.Request);
        var acquireResult = await idempotencyStore.TryAcquireAsync(
            idempotencyKey,
            requestHash,
            LockTtl,
            context.RequestAborted);

        switch (acquireResult.Status)
        {
            case IdempotencyAcquireStatus.Conflict:
                await WriteConflictAsync(
                    context,
                    KeyConflictCode,
                    "The provided Idempotency-Key has already been used with a different request payload.");
                return;

            case IdempotencyAcquireStatus.InProgress:
                await WriteConflictAsync(
                    context,
                    RequestInProgressCode,
                    "A request with the provided Idempotency-Key is currently being processed.");
                return;

            case IdempotencyAcquireStatus.Completed when acquireResult.Record is not null:
                context.Response.StatusCode = acquireResult.Record.StatusCode;
                context.Response.ContentType = string.IsNullOrWhiteSpace(acquireResult.Record.ContentType)
                    ? DefaultJsonContentType
                    : acquireResult.Record.ContentType;
                context.Response.Headers[ReplayedHeader] = ReplayedHeaderValue;
                await context.Response.WriteAsync(
                    acquireResult.Record.ResponseBody,
                    Encoding.UTF8,
                    context.RequestAborted);
                return;

            case IdempotencyAcquireStatus.Acquired:
                await ExecuteAndPersistAsync(context, idempotencyStore, idempotencyKey, requestHash);
                return;

            default:
                await next(context);
                return;
        }
    }

    private async Task ExecuteAndPersistAsync(
        HttpContext context,
        IIdempotencyStore idempotencyStore,
        string idempotencyKey,
        string requestHash)
    {
        var originalBody = context.Response.Body;
        await using var buffer = new MemoryStream();
        context.Response.Body = buffer;

        try
        {
            await next(context);

            buffer.Position = 0;
            var responseBody = await ReadBodyAsStringAsync(buffer, context.RequestAborted);

            if (context.Response.StatusCode is >= StatusCodes.Status200OK and < StatusCodes.Status300MultipleChoices)
            {
                var contentType = string.IsNullOrWhiteSpace(context.Response.ContentType)
                    ? DefaultJsonContentType
                    : context.Response.ContentType;

                await idempotencyStore.SaveResponseAsync(
                    idempotencyKey,
                    requestHash,
                    context.Response.StatusCode,
                    responseBody,
                    contentType,
                    ReplayTtl,
                    context.RequestAborted);
            }
            else
            {
                await idempotencyStore.ReleaseLockAsync(idempotencyKey, context.RequestAborted);
            }

            buffer.Position = 0;
            await buffer.CopyToAsync(originalBody, context.RequestAborted);
        }
        catch
        {
            await idempotencyStore.ReleaseLockAsync(idempotencyKey, CancellationToken.None);
            throw;
        }
        finally
        {
            context.Response.Body = originalBody;
        }
    }

    private static bool ShouldProcess(HttpContext context, out string idempotencyKey)
    {
        idempotencyKey = string.Empty;

        if (!HttpMethods.IsPost(context.Request.Method))
        {
            return false;
        }

        var path = context.Request.Path.Value;
        if (string.IsNullOrEmpty(path) || !IsProtectedPath(path))
        {
            return false;
        }

        if (!context.Request.Headers.TryGetValue(IdempotencyKeyHeader, out var headerValues))
        {
            return false;
        }

        var rawKey = headerValues.FirstOrDefault()?.Trim();
        if (string.IsNullOrEmpty(rawKey) || rawKey.Length > MaxKeyLength)
        {
            return false;
        }

        idempotencyKey = rawKey;
        return true;
    }

    private static bool IsProtectedPath(string path)
    {
        foreach (var segment in ProtectedPathSegments)
        {
            if (path.Contains(segment, StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }
        }

        return false;
    }

    private static async Task<string> ComputeRequestHashAsync(HttpRequest request)
    {
        request.EnableBuffering();
        request.Body.Position = 0;

        using var memoryStream = new MemoryStream();
        await request.Body.CopyToAsync(memoryStream, request.HttpContext.RequestAborted);
        request.Body.Position = 0;

        var hashBytes = SHA256.HashData(memoryStream.ToArray());
        return Convert.ToHexString(hashBytes);
    }

    private static async Task<string> ReadBodyAsStringAsync(MemoryStream stream, CancellationToken cancellationToken)
    {
        using var reader = new StreamReader(stream, Encoding.UTF8, detectEncodingFromByteOrderMarks: false, leaveOpen: true);
        return await reader.ReadToEndAsync(cancellationToken);
    }

    private static Task WriteConflictAsync(HttpContext context, string errorCode, string detail)
    {
        context.Response.StatusCode = StatusCodes.Status409Conflict;
        context.Response.ContentType = ProblemContentType;

        var problem = new ProblemDetails
        {
            Status = StatusCodes.Status409Conflict,
            Title = "Conflict",
            Detail = detail,
            Type = errorCode,
            Instance = context.Request.Path
        };
        problem.Extensions["code"] = errorCode;

        return context.Response.WriteAsJsonAsync(
            problem,
            options: null,
            contentType: ProblemContentType,
            cancellationToken: context.RequestAborted);
    }
}
