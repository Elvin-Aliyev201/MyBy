using System.Net.Sockets;
using System.Text.Json;
using HPS.BuildingBlocks.Application.Caching;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using StackExchange.Redis;

namespace HPS.BuildingBlocks.Infrastructure.Caching;

internal sealed class ResilientCacheService : ICacheService, IDisposable
{
    private const int StripeCount = 64;
    private const long DefaultNamespaceVersion = 1;
    private const string RedisProviderName = "Redis";
    private const string MemoryFallbackProviderName = "MemoryFallback";

    private static readonly TimeSpan CircuitBreakDuration = TimeSpan.FromSeconds(30);
    private static readonly TimeSpan NamespaceVersionTtl = TimeSpan.FromHours(24);
    private static readonly JsonSerializerOptions SerializerOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true
    };

    private readonly IDistributedCache _distributedCache;
    private readonly IMemoryCache _memoryCache;
    private readonly ILogger<ResilientCacheService> _logger;
    private readonly bool _redisConfigured;
    private readonly SemaphoreSlim[] _stripes;
    private long _redisDisabledUntilTicks;

    public ResilientCacheService(
        IDistributedCache distributedCache,
        IMemoryCache memoryCache,
        IOptions<RedisCacheOptions> options,
        ILogger<ResilientCacheService> logger)
    {
        _distributedCache = distributedCache;
        _memoryCache = memoryCache;
        _logger = logger;
        _redisConfigured = options.Value.Enabled && !string.IsNullOrWhiteSpace(options.Value.ConnectionString);
        _stripes = new SemaphoreSlim[StripeCount];

        for (var i = 0; i < StripeCount; i++)
        {
            _stripes[i] = new SemaphoreSlim(1, 1);
        }
    }

    public string ProviderName =>
        IsRedisAvailable ? RedisProviderName : MemoryFallbackProviderName;

    private bool IsRedisAvailable =>
        _redisConfigured && DateTimeOffset.UtcNow.UtcTicks >= Interlocked.Read(ref _redisDisabledUntilTicks);

    public async Task<T?> GetAsync<T>(string key, CancellationToken cancellationToken = default)
    {
        var (_, value) = await TryGetInternalAsync<T>(key, cancellationToken);
        return value;
    }

    public async Task SetAsync<T>(
        string key,
        T value,
        TimeSpan absoluteExpiration,
        CancellationToken cancellationToken = default)
    {
        if (IsRedisAvailable)
        {
            try
            {
                var payload = JsonSerializer.Serialize(value, SerializerOptions);
                await _distributedCache.SetStringAsync(
                    key,
                    payload,
                    new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = absoluteExpiration },
                    cancellationToken);
                return;
            }
            catch (Exception ex) when (IsTransientCacheException(ex))
            {
                TripCircuitBreaker(ex, key);
            }
        }

        _memoryCache.Set(key, value, absoluteExpiration);
    }

    public async Task<T> GetOrCreateAsync<T>(
        string key,
        Func<CancellationToken, Task<T>> factory,
        TimeSpan absoluteExpiration,
        CancellationToken cancellationToken = default)
    {
        var (found, cached) = await TryGetInternalAsync<T>(key, cancellationToken);
        if (found)
        {
            return cached!;
        }

        var gate = _stripes[GetStripeIndex(key)];
        await gate.WaitAsync(cancellationToken);
        try
        {
            (found, cached) = await TryGetInternalAsync<T>(key, cancellationToken);
            if (found)
            {
                return cached!;
            }

            var created = await factory(cancellationToken);
            await SetAsync(key, created, absoluteExpiration, cancellationToken);
            return created;
        }
        finally
        {
            gate.Release();
        }
    }

    public async Task RemoveAsync(string key, CancellationToken cancellationToken = default)
    {
        _memoryCache.Remove(key);

        if (!IsRedisAvailable)
        {
            return;
        }

        try
        {
            await _distributedCache.RemoveAsync(key, cancellationToken);
        }
        catch (Exception ex) when (IsTransientCacheException(ex))
        {
            TripCircuitBreaker(ex, key);
        }
    }

    public async Task<long> GetNamespaceVersionAsync(string namespaceKey, CancellationToken cancellationToken = default)
    {
        var (found, version) = await TryGetInternalAsync<long>(namespaceKey, cancellationToken);
        if (found && version > 0)
        {
            return version;
        }

        await SetNamespaceVersionAsync(namespaceKey, DefaultNamespaceVersion, cancellationToken);
        return DefaultNamespaceVersion;
    }

    public async Task<long> BumpNamespaceVersionAsync(string namespaceKey, CancellationToken cancellationToken = default)
    {
        var (_, current) = await TryGetInternalAsync<long>(namespaceKey, cancellationToken);
        var nextVersion = Math.Max(DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(), current + 1);
        await SetNamespaceVersionAsync(namespaceKey, nextVersion, cancellationToken);
        return nextVersion;
    }

    public void Dispose()
    {
        foreach (var stripe in _stripes)
        {
            stripe.Dispose();
        }
    }

    private async Task SetNamespaceVersionAsync(string namespaceKey, long version, CancellationToken cancellationToken)
    {
        _memoryCache.Set(namespaceKey, version, NamespaceVersionTtl);

        if (!IsRedisAvailable)
        {
            return;
        }

        try
        {
            var payload = JsonSerializer.Serialize(version, SerializerOptions);
            await _distributedCache.SetStringAsync(
                namespaceKey,
                payload,
                new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = NamespaceVersionTtl },
                cancellationToken);
        }
        catch (Exception ex) when (IsTransientCacheException(ex))
        {
            TripCircuitBreaker(ex, namespaceKey);
        }
    }

    private async Task<(bool Found, T? Value)> TryGetInternalAsync<T>(string key, CancellationToken cancellationToken)
    {
        if (IsRedisAvailable)
        {
            try
            {
                var payload = await _distributedCache.GetStringAsync(key, cancellationToken);
                if (payload is null)
                {
                    return (false, default);
                }

                var deserialized = JsonSerializer.Deserialize<T>(payload, SerializerOptions);
                return deserialized is null ? (false, default) : (true, deserialized);
            }
            catch (Exception ex) when (IsTransientCacheException(ex))
            {
                TripCircuitBreaker(ex, key);
            }
        }

        if (_memoryCache.TryGetValue(key, out T? fallbackValue) && fallbackValue is not null)
        {
            return (true, fallbackValue);
        }

        return (false, default);
    }

    private void TripCircuitBreaker(Exception exception, string key)
    {
        var disabledUntil = DateTimeOffset.UtcNow.Add(CircuitBreakDuration).UtcTicks;
        Interlocked.Exchange(ref _redisDisabledUntilTicks, disabledUntil);
        _logger.LogWarning(
            exception,
            "Distributed cache operation failed for key {CacheKey}. Falling back to in-memory cache for {DurationSeconds}s.",
            key,
            (int)CircuitBreakDuration.TotalSeconds);
    }

    private static bool IsTransientCacheException(Exception exception) =>
        exception is RedisException or SocketException or TimeoutException or IOException;

    private static int GetStripeIndex(string key) =>
        (StringComparer.Ordinal.GetHashCode(key) & int.MaxValue) % StripeCount;
}
