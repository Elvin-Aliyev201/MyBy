using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Domain.Errors;
using HPS.Modules.Ai.Infrastructure.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace HPS.Modules.Ai.Infrastructure.Services;

internal sealed class RustAiEngineClient : IAiEngineClient, IDisposable
{
    private const string InternalSecretHeader = "X-Hps-Internal-Secret";
    private const string CorrelationIdHeader = "X-Correlation-Id";
    private const string HealthPath = "/health";
    private const string PlanPath = "/v1/plan";
    private const string RepairPath = "/v1/repair";
    private const string EnrichCatalogPath = "/v1/catalog/enrich";
    private const string AuditPath = "/v1/audit";
    private const string AskStreamPath = "/v1/ask/stream";
    private const string CopilotProposePath = "/v1/copilot/propose";
    private const string InsightsPath = "/v1/insights";
    private const string DefaultProviderName = "hps-ai-rust";

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly HttpClient _httpClient;
    private readonly AiOptions _options;
    private readonly ILogger<RustAiEngineClient> _logger;

    public RustAiEngineClient(
        IOptions<AiOptions> options,
        ILogger<RustAiEngineClient> logger)
    {
        _options = options.Value;
        _logger = logger;

        var handler = new SocketsHttpHandler
        {
            PooledConnectionLifetime = TimeSpan.FromMinutes(5),
            ConnectTimeout = TimeSpan.FromSeconds(10)
        };

        var baseUrl = _options.ResolveBaseUrl();
        var timeoutSeconds = _options.TimeoutSeconds > 0 ? _options.TimeoutSeconds : 90;

        _httpClient = new HttpClient(handler, disposeHandler: true)
        {
            BaseAddress = new Uri(baseUrl + "/", UriKind.Absolute),
            Timeout = TimeSpan.FromSeconds(timeoutSeconds)
        };
    }

    public async Task<Result<AiEngineHealthResponse>> CheckHealthAsync(
        CancellationToken cancellationToken = default)
    {
        var stopwatch = Stopwatch.StartNew();
        try
        {
            using var request = CreateRequest(HttpMethod.Get, HealthPath);
            using var response = await _httpClient.SendAsync(request, cancellationToken);
            stopwatch.Stop();

            if (!response.IsSuccessStatusCode)
            {
                return Result.Failure<AiEngineHealthResponse>(AiErrors.EngineUnavailable);
            }

            var payload = await response.Content.ReadFromJsonAsync<HealthPayload>(JsonOptions, cancellationToken);
            if (payload is null)
            {
                return Result.Failure<AiEngineHealthResponse>(AiErrors.EngineInvalidResponse);
            }

            return Result.Success(new AiEngineHealthResponse(
                payload.Status ?? "ok",
                string.IsNullOrWhiteSpace(payload.Provider) ? DefaultProviderName : payload.Provider,
                payload.Model,
                (int)stopwatch.ElapsedMilliseconds));
        }
        catch (Exception ex) when (ex is HttpRequestException or JsonException || (ex is TaskCanceledException && !cancellationToken.IsCancellationRequested))
        {
            _logger.LogWarning(ex, "AI engine health check failed.");
            return Result.Failure<AiEngineHealthResponse>(AiErrors.EngineUnavailable);
        }
    }

    public async Task<Result<AiEnginePlanResponse>> GeneratePlanAsync(
        AiEnginePlanRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            using var httpRequest = CreateRequest(HttpMethod.Post, PlanPath);
            httpRequest.Content = JsonContent.Create(request, options: JsonOptions);

            using var response = await _httpClient.SendAsync(httpRequest, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await ReadTruncatedBodyAsync(response, cancellationToken);
                _logger.LogWarning(
                    "AI engine plan generation returned HTTP {StatusCode}: {Body}",
                    (int)response.StatusCode,
                    errorBody);
                return Result.Failure<AiEnginePlanResponse>(MapHttpError(response.StatusCode));
            }

            var payload = await response.Content.ReadFromJsonAsync<AiEnginePlanResponse>(JsonOptions, cancellationToken);
            if (payload is null || string.IsNullOrWhiteSpace(payload.Status))
            {
                return Result.Failure<AiEnginePlanResponse>(AiErrors.EngineInvalidResponse);
            }

            return Result.Success(payload);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "AI engine plan generation connection failed.");
            return Result.Failure<AiEnginePlanResponse>(AiErrors.EngineUnavailable);
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(ex, "AI engine plan generation timed out.");
            return Result.Failure<AiEnginePlanResponse>(AiErrors.EngineUnavailable);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "AI engine plan generation returned invalid JSON.");
            return Result.Failure<AiEnginePlanResponse>(AiErrors.EngineInvalidResponse);
        }
    }

    public async Task<Result<AiEngineRepairResponse>> RepairPlanAsync(
        AiEngineRepairRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            using var httpRequest = CreateRequest(HttpMethod.Post, RepairPath);
            httpRequest.Content = JsonContent.Create(request, options: JsonOptions);

            using var response = await _httpClient.SendAsync(httpRequest, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await ReadTruncatedBodyAsync(response, cancellationToken);
                _logger.LogWarning(
                    "AI engine repair returned HTTP {StatusCode}: {Body}",
                    (int)response.StatusCode,
                    errorBody);
                return Result.Failure<AiEngineRepairResponse>(MapHttpError(response.StatusCode));
            }

            var payload = await response.Content.ReadFromJsonAsync<AiEngineRepairResponse>(JsonOptions, cancellationToken);
            if (payload is null || string.IsNullOrWhiteSpace(payload.Status))
            {
                return Result.Failure<AiEngineRepairResponse>(AiErrors.EngineInvalidResponse);
            }

            return Result.Success(payload);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "AI engine repair connection failed.");
            return Result.Failure<AiEngineRepairResponse>(AiErrors.EngineUnavailable);
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(ex, "AI engine repair timed out.");
            return Result.Failure<AiEngineRepairResponse>(AiErrors.EngineUnavailable);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "AI engine repair returned invalid JSON.");
            return Result.Failure<AiEngineRepairResponse>(AiErrors.EngineInvalidResponse);
        }
    }

    public async Task<Result<AiEngineEnrichProductResponse>> EnrichProductAsync(
        AiEngineEnrichProductRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            using var httpRequest = CreateRequest(HttpMethod.Post, EnrichCatalogPath);
            httpRequest.Content = JsonContent.Create(request, options: JsonOptions);

            using var response = await _httpClient.SendAsync(httpRequest, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await ReadTruncatedBodyAsync(response, cancellationToken);
                _logger.LogWarning(
                    "AI engine catalog enrich returned HTTP {StatusCode}: {Body}",
                    (int)response.StatusCode,
                    errorBody);
                return Result.Failure<AiEngineEnrichProductResponse>(MapHttpError(response.StatusCode));
            }

            var payload = await response.Content.ReadFromJsonAsync<AiEngineEnrichProductResponse>(
                JsonOptions,
                cancellationToken);
            if (payload is null)
            {
                return Result.Failure<AiEngineEnrichProductResponse>(AiErrors.EngineInvalidResponse);
            }

            return Result.Success(payload);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "AI engine catalog enrich connection failed.");
            return Result.Failure<AiEngineEnrichProductResponse>(AiErrors.EngineUnavailable);
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(ex, "AI engine catalog enrich timed out.");
            return Result.Failure<AiEngineEnrichProductResponse>(AiErrors.EngineUnavailable);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "AI engine catalog enrich returned invalid JSON.");
            return Result.Failure<AiEngineEnrichProductResponse>(AiErrors.EngineInvalidResponse);
        }
    }

    public async Task<Result<AiEngineAuditStoreResponse>> AuditStoreAsync(
        AiEngineAuditStoreRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            using var httpRequest = CreateRequest(HttpMethod.Post, AuditPath);
            httpRequest.Content = JsonContent.Create(request, options: JsonOptions);

            using var response = await _httpClient.SendAsync(httpRequest, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await ReadTruncatedBodyAsync(response, cancellationToken);
                _logger.LogWarning(
                    "AI engine store audit returned HTTP {StatusCode}: {Body}",
                    (int)response.StatusCode,
                    errorBody);
                return Result.Failure<AiEngineAuditStoreResponse>(MapHttpError(response.StatusCode));
            }

            var payload = await response.Content.ReadFromJsonAsync<AiEngineAuditStoreResponse>(
                JsonOptions,
                cancellationToken);
            if (payload is null)
            {
                return Result.Failure<AiEngineAuditStoreResponse>(AiErrors.EngineInvalidResponse);
            }

            return Result.Success(payload);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "AI engine store audit connection failed.");
            return Result.Failure<AiEngineAuditStoreResponse>(AiErrors.EngineUnavailable);
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(ex, "AI engine store audit timed out.");
            return Result.Failure<AiEngineAuditStoreResponse>(AiErrors.EngineUnavailable);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "AI engine store audit returned invalid JSON.");
            return Result.Failure<AiEngineAuditStoreResponse>(AiErrors.EngineInvalidResponse);
        }
    }

    public async Task<Result<AiEngineCopilotProposeResponse>> ProposeCopilotActionsAsync(
        AiEngineCopilotProposeRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            using var httpRequest = CreateRequest(HttpMethod.Post, CopilotProposePath);
            httpRequest.Content = JsonContent.Create(request, options: JsonOptions);

            using var response = await _httpClient.SendAsync(httpRequest, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await ReadTruncatedBodyAsync(response, cancellationToken);
                _logger.LogWarning(
                    "AI engine copilot propose returned HTTP {StatusCode}: {Body}",
                    (int)response.StatusCode,
                    errorBody);
                return Result.Failure<AiEngineCopilotProposeResponse>(MapHttpError(response.StatusCode));
            }

            var payload = await response.Content.ReadFromJsonAsync<AiEngineCopilotProposeResponse>(JsonOptions, cancellationToken);
            if (payload is null || string.IsNullOrWhiteSpace(payload.Status))
            {
                return Result.Failure<AiEngineCopilotProposeResponse>(AiErrors.EngineInvalidResponse);
            }

            return Result.Success(payload);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "AI engine copilot propose connection failed.");
            return Result.Failure<AiEngineCopilotProposeResponse>(AiErrors.EngineUnavailable);
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(ex, "AI engine copilot propose timed out.");
            return Result.Failure<AiEngineCopilotProposeResponse>(AiErrors.EngineUnavailable);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "AI engine copilot propose returned invalid JSON.");
            return Result.Failure<AiEngineCopilotProposeResponse>(AiErrors.EngineInvalidResponse);
        }
    }

    public async Task<Result> StreamAskAsync(
        AiEngineAskStreamRequest request,
        Func<string, CancellationToken, Task> onSseLine,
        CancellationToken cancellationToken = default)
    {
        try
        {
            using var httpRequest = CreateRequest(HttpMethod.Post, AskStreamPath);
            httpRequest.Content = JsonContent.Create(request, options: JsonOptions);

            using var response = await _httpClient.SendAsync(
                httpRequest,
                HttpCompletionOption.ResponseHeadersRead,
                cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await ReadTruncatedBodyAsync(response, cancellationToken);
                _logger.LogWarning(
                    "AI engine stream ask returned HTTP {StatusCode}: {Body}",
                    (int)response.StatusCode,
                    errorBody);
                return Result.Failure(MapHttpError(response.StatusCode));
            }

            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var reader = new StreamReader(stream);

            while (await reader.ReadLineAsync(cancellationToken) is { } line)
            {
                if (string.IsNullOrWhiteSpace(line))
                {
                    continue;
                }

                await onSseLine(line, cancellationToken);
            }

            return Result.Success();
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "AI engine stream ask connection failed.");
            return Result.Failure(AiErrors.EngineUnavailable);
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(ex, "AI engine stream ask timed out.");
            return Result.Failure(AiErrors.EngineUnavailable);
        }
    }

    public async Task<Result<AiEngineInsightsResponse>> GenerateInsightsAsync(
        AiEngineInsightsRequest request,
        CancellationToken cancellationToken = default)
    {
        try
        {
            using var httpRequest = CreateRequest(HttpMethod.Post, InsightsPath);
            httpRequest.Content = JsonContent.Create(request, options: JsonOptions);

            using var response = await _httpClient.SendAsync(httpRequest, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await ReadTruncatedBodyAsync(response, cancellationToken);
                _logger.LogWarning(
                    "AI engine insights returned HTTP {StatusCode}: {Body}",
                    (int)response.StatusCode,
                    errorBody);
                return Result.Failure<AiEngineInsightsResponse>(MapHttpError(response.StatusCode));
            }

            var payload = await response.Content.ReadFromJsonAsync<AiEngineInsightsResponse>(JsonOptions, cancellationToken);
            if (payload is null)
            {
                return Result.Failure<AiEngineInsightsResponse>(AiErrors.EngineInvalidResponse);
            }

            return Result.Success(payload);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "AI engine insights connection failed.");
            return Result.Failure<AiEngineInsightsResponse>(AiErrors.EngineUnavailable);
        }
        catch (TaskCanceledException ex) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning(ex, "AI engine insights timed out.");
            return Result.Failure<AiEngineInsightsResponse>(AiErrors.EngineUnavailable);
        }
        catch (JsonException ex)
        {
            _logger.LogWarning(ex, "AI engine insights returned invalid JSON.");
            return Result.Failure<AiEngineInsightsResponse>(AiErrors.EngineInvalidResponse);
        }
    }

    public void Dispose()
    {
        _httpClient.Dispose();
    }

    private HttpRequestMessage CreateRequest(HttpMethod method, string relativePath)
    {
        var request = new HttpRequestMessage(method, relativePath.TrimStart('/'));

        if (!string.IsNullOrWhiteSpace(_options.InternalSecret))
        {
            request.Headers.TryAddWithoutValidation(InternalSecretHeader, _options.InternalSecret);
        }

        var correlationId = Activity.Current?.Id ?? Guid.NewGuid().ToString("N");
        request.Headers.TryAddWithoutValidation(CorrelationIdHeader, correlationId);

        return request;
    }

    private static Error MapHttpError(HttpStatusCode statusCode) =>
        statusCode switch
        {
            HttpStatusCode.TooManyRequests => AiErrors.RateLimited,
            HttpStatusCode.ServiceUnavailable => AiErrors.Overloaded,
            HttpStatusCode.BadGateway => AiErrors.EngineInvalidResponse,
            _ => AiErrors.EngineUnavailable
        };

    private static async Task<string> ReadTruncatedBodyAsync(
        HttpResponseMessage response,
        CancellationToken cancellationToken)
    {
        try
        {
            var raw = await response.Content.ReadAsStringAsync(cancellationToken);
            if (string.IsNullOrEmpty(raw))
            {
                return string.Empty;
            }

            return raw.Length <= 400 ? raw : raw[..400];
        }
        catch (Exception) when (!cancellationToken.IsCancellationRequested)
        {
            return string.Empty;
        }
    }

    private sealed record HealthPayload(string? Status, string? Provider, string? Model);
}
