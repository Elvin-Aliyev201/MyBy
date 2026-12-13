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

    private const string FunnelStageDiscoveryLayout = "DiscoveryLayout";
    private const string FunnelStageDiscoverySearch = "DiscoverySearch";
    private const string FunnelStageConfigValidate = "ConfigValidate";
    private const string FunnelStageConfigPublish = "ConfigPublish";
    private const string FunnelStageCheckout = "Checkout";
    private const string FunnelStageUserRegister = "UserRegister";
    private const string FunnelStageTenantCreate = "TenantCreate";

    private readonly ConcurrentQueue<double> _discoveryLatenciesMs = new();
    private long _discoveryRequestCount;
    private long _discoverySearchCount;
    private long _configValidationCount;
    private long _configValidationFailureCount;
    private long _configPublishCount;
    private long _checkoutCount;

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
                Interlocked.Increment(ref _discoveryRequestCount);
                EnqueueDiscoveryLatency(elapsedMs);
            }

            funnelStage = FunnelStageDiscoveryLayout;
        }
        else if (normalizedPath.Contains(DiscoverySearchPathSegment, StringComparison.OrdinalIgnoreCase))
        {
            if (statusCode is >= StatusCodes.Status200OK and < StatusCodes.Status500InternalServerError)
            {
                Interlocked.Increment(ref _discoveryRequestCount);
                Interlocked.Increment(ref _discoverySearchCount);
                EnqueueDiscoveryLatency(elapsedMs);
            }

            funnelStage = FunnelStageDiscoverySearch;
        }
        else if (normalizedPath.Contains(ConfigsPathSegment, StringComparison.OrdinalIgnoreCase)
            && normalizedPath.EndsWith(ValidatePathSuffix, StringComparison.OrdinalIgnoreCase))
        {
            Interlocked.Increment(ref _configValidationCount);
            if (statusCode >= StatusCodes.Status400BadRequest)
            {
                Interlocked.Increment(ref _configValidationFailureCount);
            }

            funnelStage = FunnelStageConfigValidate;
        }
        else if (normalizedPath.Contains(ConfigsPathSegment, StringComparison.OrdinalIgnoreCase)
            && normalizedPath.EndsWith(PublishPathSuffix, StringComparison.OrdinalIgnoreCase))
        {
            if (statusCode is >= StatusCodes.Status200OK and < StatusCodes.Status300MultipleChoices)
            {
                Interlocked.Increment(ref _configPublishCount);
            }

            funnelStage = FunnelStageConfigPublish;
        }
        else if (normalizedPath.EndsWith(CheckoutPathSuffix, StringComparison.OrdinalIgnoreCase))
        {
            if (statusCode is >= StatusCodes.Status200OK and < StatusCodes.Status300MultipleChoices)
            {
                Interlocked.Increment(ref _checkoutCount);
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

    public PilotTelemetrySnapshot GetSnapshot()
    {
        var samples = _discoveryLatenciesMs.ToArray();
        double p50Ms = 0;
        double p95Ms = 0;
        double avgMs = 0;

        if (samples.Length > 0)
        {
            Array.Sort(samples);
            p50Ms = Math.Round(ComputePercentile(samples, 50), 2, MidpointRounding.AwayFromZero);
            p95Ms = Math.Round(ComputePercentile(samples, 95), 2, MidpointRounding.AwayFromZero);
            avgMs = Math.Round(samples.Average(), 2, MidpointRounding.AwayFromZero);
        }

        return new PilotTelemetrySnapshot(
            Interlocked.Read(ref _discoveryRequestCount),
            Interlocked.Read(ref _discoverySearchCount),
            Interlocked.Read(ref _configValidationCount),
            Interlocked.Read(ref _configValidationFailureCount),
            Interlocked.Read(ref _configPublishCount),
            Interlocked.Read(ref _checkoutCount),
            p50Ms,
            p95Ms,
            avgMs);
    }

    private void EnqueueDiscoveryLatency(double elapsedMs)
    {
        _discoveryLatenciesMs.Enqueue(elapsedMs);
        while (_discoveryLatenciesMs.Count > MaxLatencySamples && _discoveryLatenciesMs.TryDequeue(out _))
        {
        }
    }

    private static double ComputePercentile(double[] sortedSamples, double percentile)
    {
        var index = (int)Math.Ceiling(percentile / 100.0 * sortedSamples.Length) - 1;
        var clampedIndex = Math.Clamp(index, 0, sortedSamples.Length - 1);
        return sortedSamples[clampedIndex];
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
