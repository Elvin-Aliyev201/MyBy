namespace HPS.BuildingBlocks.Application.Caching;

public sealed record IdempotencyRecord(
    string RequestHash,
    bool IsCompleted,
    int StatusCode,
    string ResponseBody,
    string ContentType);

public enum IdempotencyAcquireStatus
{
    Acquired,
    InProgress,
    Completed,
    Conflict
}

public sealed record IdempotencyAcquireResult(
    IdempotencyAcquireStatus Status,
    IdempotencyRecord? Record);

public interface IIdempotencyStore
{
    Task<IdempotencyAcquireResult> TryAcquireAsync(
        string key,
        string requestHash,
        TimeSpan lockTtl,
        CancellationToken cancellationToken = default);

    Task SaveResponseAsync(
        string key,
        string requestHash,
        int statusCode,
        string responseBody,
        string contentType,
        TimeSpan replayTtl,
        CancellationToken cancellationToken = default);

    Task ReleaseLockAsync(
        string key,
        CancellationToken cancellationToken = default);
}
