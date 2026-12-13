using System.Collections.Concurrent;

namespace HPS.Api.Services;

public sealed class PilotTelemetryService(ILogger<PilotTelemetryService> logger)
{
    private const int MaxLatencySamples = 500;
    private const string DiscoveryLayoutPathSegment = "/discovery/layout";
    private const string DiscoverySearchPathSegment = "/discovery/search";
    private const string ConfigsPathSegment = "/configs/";
    private const string ValidatePathSuffix = "/validate";
    private const string PublishPathSuffix = "/publish";
    private const string CheckoutPathSuffix = "/checkout";
    private const string AuthRegisterPath = "/api/v1/auth/register";
    private const string TenantsBasePath = "/api/v1/tenants";
    private const string TenantsRoutePrefix = "/api/v1/tenants/";
    private const string StorefrontRoutePrefix = "/api/v1/storefront/";
    private const string TenantKeyPrefix = "tenant:";
    private const string SlugKeyPrefix = "slug:";
    private const string UnscopedKey = "unscoped";

    private const string FunnelStageDiscoveryLayout = "DiscoveryLayout";
    private const string FunnelStageDiscoverySearch = "DiscoverySearch";
    private const string FunnelStageConfigValidate = "ConfigValidate";
    private const string FunnelStageConfigPublish = "ConfigPublish";
    private const string FunnelStageCheckout = "Checkout";
    private const string FunnelStageUserRegister = "UserRegister";
    private const string FunnelStageTenantCreate = "TenantCreate";

    private readonly ConcurrentDictionary<string, TenantTelemetryBucket> _buckets = new(StringComparer.OrdinalIgnoreCase);

    public void RecordHttpEvent(string method, string path, int statusCode, double elapsedMs)
    {
        if (string.IsNullOrWhiteSpace(path))
        {
            return;
        }

        var normalizedPath = path.TrimEnd('/');
        string? funnelStage = null;

        if (normalizedPath.Contains(DiscoveryLayoutPathSegment, StringComparison.OrdinalIgnoreCase))
        {
            if (statusCode is >= StatusCodes.Status200OK and < StatusCodes.Status500InternalServerError)
            {
                var bucket = GetBucket(normalizedPath);
                bucket.IncrementDiscoveryRequest();
                bucket.EnqueueDiscoveryLatency(elapsedMs);
            }

            funnelStage = FunnelStageDiscoveryLayout;
        }
        else if (normalizedPath.Contains(DiscoverySearchPathSegment, StringComparison.OrdinalIgnoreCase))
        {
            if (statusCode is >= StatusCodes.Status200OK and < StatusCodes.Status500InternalServerError)
            {
                var bucket = GetBucket(normalizedPath);
                bucket.IncrementDiscoveryRequest();
                bucket.IncrementDiscoverySearch();
                bucket.EnqueueDiscoveryLatency(elapsedMs);
            }

            funnelStage = FunnelStageDiscoverySearch;
        }
        else if (normalizedPath.Contains(ConfigsPathSegment, StringComparison.OrdinalIgnoreCase)
            && normalizedPath.EndsWith(ValidatePathSuffix, StringComparison.OrdinalIgnoreCase))
        {
            var bucket = GetBucket(normalizedPath);
            bucket.IncrementConfigValidation();
            if (statusCode >= StatusCodes.Status400BadRequest)
            {
                bucket.IncrementConfigValidationFailure();
            }

            funnelStage = FunnelStageConfigValidate;
        }
        else if (normalizedPath.Contains(ConfigsPathSegment, StringComparison.OrdinalIgnoreCase)
            && normalizedPath.EndsWith(PublishPathSuffix, StringComparison.OrdinalIgnoreCase))
        {
            if (statusCode is >= StatusCodes.Status200OK and < StatusCodes.Status300MultipleChoices)
            {
                var bucket = GetBucket(normalizedPath);
                bucket.IncrementConfigPublish();
            }

            funnelStage = FunnelStageConfigPublish;
        }
        else if (normalizedPath.EndsWith(CheckoutPathSuffix, StringComparison.OrdinalIgnoreCase))
        {
            if (statusCode is >= StatusCodes.Status200OK and < StatusCodes.Status300MultipleChoices)
            {
                var bucket = GetBucket(normalizedPath);
                bucket.IncrementCheckout();
            }

            funnelStage = FunnelStageCheckout;
        }
        else if (normalizedPath.Equals(AuthRegisterPath, StringComparison.OrdinalIgnoreCase))
        {
            funnelStage = FunnelStageUserRegister;
        }
        else if (normalizedPath.Equals(TenantsBasePath, StringComparison.OrdinalIgnoreCase)
            && string.Equals(method, HttpMethods.Post, StringComparison.OrdinalIgnoreCase))
        {
            funnelStage = FunnelStageTenantCreate;
        }

        if (funnelStage is not null)
        {
            logger.LogInformation(
                "FunnelEvent {FunnelStage} {Method} {Path} responded {StatusCode} in {ElapsedMs:0.00} ms",
                funnelStage,
                method,
                path,
                statusCode,
                elapsedMs);
        }
    }

    public PilotTelemetrySnapshot GetSnapshot() => AggregateBuckets(_buckets.Values);

    public PilotTelemetrySnapshot GetSnapshot(
        IReadOnlyCollection<Guid> tenantIds,
        IReadOnlyCollection<string> slugs)
    {
        ArgumentNullException.ThrowIfNull(tenantIds);
        ArgumentNullException.ThrowIfNull(slugs);

        var keys = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var tenantId in tenantIds)
        {
            if (tenantId != Guid.Empty)
            {
                keys.Add(FormatTenantKey(tenantId));
            }
        }

        foreach (var slug in slugs)
        {
            if (!string.IsNullOrWhiteSpace(slug))
            {
                keys.Add(FormatSlugKey(slug));
            }
        }

        var selectedBuckets = new List<TenantTelemetryBucket>(keys.Count);
        foreach (var key in keys)
        {
            if (_buckets.TryGetValue(key, out var bucket))
            {
                selectedBuckets.Add(bucket);
            }
        }

        return AggregateBuckets(selectedBuckets);
    }

    private TenantTelemetryBucket GetBucket(string normalizedPath)
    {
        var key = ExtractScopeKey(normalizedPath);
        return _buckets.GetOrAdd(key, static _ => new TenantTelemetryBucket());
    }

    private static string ExtractScopeKey(string normalizedPath)
    {
        if (normalizedPath.StartsWith(TenantsRoutePrefix, StringComparison.OrdinalIgnoreCase))
        {
            var segment = ExtractFirstSegment(normalizedPath, TenantsRoutePrefix.Length);
            if (Guid.TryParse(segment, out var tenantId) && tenantId != Guid.Empty)
            {
                return FormatTenantKey(tenantId);
            }
        }

        if (normalizedPath.StartsWith(StorefrontRoutePrefix, StringComparison.OrdinalIgnoreCase))
        {
            var segment = ExtractFirstSegment(normalizedPath, StorefrontRoutePrefix.Length);
            if (!string.IsNullOrWhiteSpace(segment))
            {
                return FormatSlugKey(segment);
            }
        }

        return UnscopedKey;
    }

    private static string ExtractFirstSegment(string path, int startIndex)
    {
        if (startIndex >= path.Length)
        {
            return string.Empty;
        }

        var slashIndex = path.IndexOf('/', startIndex);
        return slashIndex < 0
            ? path[startIndex..]
            : path[startIndex..slashIndex];
    }

    private static string FormatTenantKey(Guid tenantId) =>
        $"{TenantKeyPrefix}{tenantId:D}";

    private static string FormatSlugKey(string slug) =>
        $"{SlugKeyPrefix}{slug.Trim().ToLowerInvariant()}";

    private static PilotTelemetrySnapshot AggregateBuckets(IEnumerable<TenantTelemetryBucket> buckets)
    {
        long discoveryRequestCount = 0;
        long discoverySearchCount = 0;
        long configValidationCount = 0;
        long configValidationFailureCount = 0;
        long configPublishCount = 0;
        long checkoutCount = 0;
        var allSamples = new List<double>();

        foreach (var bucket in buckets)
        {
            discoveryRequestCount += bucket.DiscoveryRequestCount;
            discoverySearchCount += bucket.DiscoverySearchCount;
            configValidationCount += bucket.ConfigValidationCount;
            configValidationFailureCount += bucket.ConfigValidationFailureCount;
            configPublishCount += bucket.ConfigPublishCount;
            checkoutCount += bucket.CheckoutCount;
            allSamples.AddRange(bucket.GetLatencySamples());
        }

        double p50Ms = 0;
        double p95Ms = 0;
        double avgMs = 0;

        if (allSamples.Count > 0)
        {
            allSamples.Sort();
            var sorted = allSamples.ToArray();
            p50Ms = Math.Round(ComputePercentile(sorted, 50), 2, MidpointRounding.AwayFromZero);
            p95Ms = Math.Round(ComputePercentile(sorted, 95), 2, MidpointRounding.AwayFromZero);
            avgMs = Math.Round(sorted.Average(), 2, MidpointRounding.AwayFromZero);
        }

        return new PilotTelemetrySnapshot(
            discoveryRequestCount,
            discoverySearchCount,
            configValidationCount,
            configValidationFailureCount,
            configPublishCount,
            checkoutCount,
            p50Ms,
            p95Ms,
            avgMs);
    }

    private static double ComputePercentile(double[] sortedSamples, double percentile)
    {
        var index = (int)Math.Ceiling(percentile / 100.0 * sortedSamples.Length) - 1;
        var clampedIndex = Math.Clamp(index, 0, sortedSamples.Length - 1);
        return sortedSamples[clampedIndex];
    }

    private sealed class TenantTelemetryBucket
    {
        private readonly ConcurrentQueue<double> _discoveryLatenciesMs = new();
        private long _discoveryRequestCount;
        private long _discoverySearchCount;
        private long _configValidationCount;
        private long _configValidationFailureCount;
        private long _configPublishCount;
        private long _checkoutCount;

        public long DiscoveryRequestCount => Interlocked.Read(ref _discoveryRequestCount);
        public long DiscoverySearchCount => Interlocked.Read(ref _discoverySearchCount);
        public long ConfigValidationCount => Interlocked.Read(ref _configValidationCount);
        public long ConfigValidationFailureCount => Interlocked.Read(ref _configValidationFailureCount);
        public long ConfigPublishCount => Interlocked.Read(ref _configPublishCount);
        public long CheckoutCount => Interlocked.Read(ref _checkoutCount);

        public void IncrementDiscoveryRequest() => Interlocked.Increment(ref _discoveryRequestCount);
        public void IncrementDiscoverySearch() => Interlocked.Increment(ref _discoverySearchCount);
        public void IncrementConfigValidation() => Interlocked.Increment(ref _configValidationCount);
        public void IncrementConfigValidationFailure() => Interlocked.Increment(ref _configValidationFailureCount);
        public void IncrementConfigPublish() => Interlocked.Increment(ref _configPublishCount);
        public void IncrementCheckout() => Interlocked.Increment(ref _checkoutCount);

        public void EnqueueDiscoveryLatency(double elapsedMs)
        {
            _discoveryLatenciesMs.Enqueue(elapsedMs);
            while (_discoveryLatenciesMs.Count > MaxLatencySamples && _discoveryLatenciesMs.TryDequeue(out _))
            {
            }
        }

        public double[] GetLatencySamples() => _discoveryLatenciesMs.ToArray();
    }
}

public sealed record PilotTelemetrySnapshot(
    long DiscoveryRequestCount,
    long DiscoverySearchCount,
    long ConfigValidationCount,
    long ConfigValidationFailureCount,
    long ConfigPublishCount,
    long CheckoutCount,
    double DiscoveryP50Ms,
    double DiscoveryP95Ms,
    double DiscoveryAvgMs);
