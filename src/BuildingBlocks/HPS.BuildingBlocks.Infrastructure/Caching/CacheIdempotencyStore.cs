using HPS.BuildingBlocks.Application.Caching;

namespace HPS.BuildingBlocks.Infrastructure.Caching;

public sealed class CacheIdempotencyStore : IIdempotencyStore, IDisposable
{
    private const int StripeCount = 64;
    private const string KeyPrefix = "idempotency:";

    private readonly ICacheService _cacheService;
    private readonly SemaphoreSlim[] _stripes;

    public CacheIdempotencyStore(ICacheService cacheService)
    {
        _cacheService = cacheService;
        _stripes = new SemaphoreSlim[StripeCount];
        for (var i = 0; i < StripeCount; i++)
        {
            _stripes[i] = new SemaphoreSlim(1, 1);
        }
    }

    public async Task<IdempotencyAcquireResult> TryAcquireAsync(
        string key,
        string requestHash,
        TimeSpan lockTtl,
        CancellationToken cancellationToken = default)
    {
        var cacheKey = BuildCacheKey(key);
        var gate = _stripes[GetStripeIndex(cacheKey)];
        await gate.WaitAsync(cancellationToken);
        try
        {
            var existing = await _cacheService.GetAsync<IdempotencyRecord>(cacheKey, cancellationToken);
            if (existing is not null)
            {
                if (!string.Equals(existing.RequestHash, requestHash, StringComparison.Ordinal))
                {
                    return new IdempotencyAcquireResult(IdempotencyAcquireStatus.Conflict, existing);
                }

                return existing.IsCompleted
                    ? new IdempotencyAcquireResult(IdempotencyAcquireStatus.Completed, existing)
                    : new IdempotencyAcquireResult(IdempotencyAcquireStatus.InProgress, existing);
            }

            var pending = new IdempotencyRecord(
                requestHash,
                IsCompleted: false,
                StatusCode: 0,
                ResponseBody: string.Empty,
                ContentType: string.Empty);

            await _cacheService.SetAsync(cacheKey, pending, lockTtl, cancellationToken);
            return new IdempotencyAcquireResult(IdempotencyAcquireStatus.Acquired, pending);
        }
        finally
        {
            gate.Release();
        }
    }

    public Task SaveResponseAsync(
        string key,
        string requestHash,
        int statusCode,
        string responseBody,
        string contentType,
        TimeSpan replayTtl,
        CancellationToken cancellationToken = default)
    {
        var cacheKey = BuildCacheKey(key);
        var completed = new IdempotencyRecord(
            requestHash,
            IsCompleted: true,
            statusCode,
            responseBody,
            contentType);

        return _cacheService.SetAsync(cacheKey, completed, replayTtl, cancellationToken);
    }

    public Task ReleaseLockAsync(
        string key,
        CancellationToken cancellationToken = default)
    {
        return _cacheService.RemoveAsync(BuildCacheKey(key), cancellationToken);
    }

    public void Dispose()
    {
        foreach (var stripe in _stripes)
        {
            stripe.Dispose();
        }
    }

    private static string BuildCacheKey(string key) => $"{KeyPrefix}{key}";

    private static int GetStripeIndex(string key) =>
        (StringComparer.Ordinal.GetHashCode(key) & int.MaxValue) % StripeCount;
}
