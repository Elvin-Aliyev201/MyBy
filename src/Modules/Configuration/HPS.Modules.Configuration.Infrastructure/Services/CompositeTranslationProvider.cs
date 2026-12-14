using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Infrastructure.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace HPS.Modules.Configuration.Infrastructure.Services;

internal sealed class CompositeTranslationProvider : ITranslationProvider, IDisposable
{
    private const string ProviderGoogleCloud = "GoogleCloud";
    private const string ProviderGemini = "Gemini";
    private const string ProviderNone = "None";
    private const string DefaultGeminiModel = "gemini-3.5-flash-lite";
    private const string GoogleCloudBaseUrl = "https://translation.googleapis.com/language/translate/v2";
    private const string GeminiBaseUrl = "https://generativelanguage.googleapis.com/v1beta/models";

    private readonly TranslationOptions _options;
    private readonly ILogger<CompositeTranslationProvider> _logger;
    private readonly HttpClient _httpClient;

    public CompositeTranslationProvider(
        IOptions<TranslationOptions> options,
        ILogger<CompositeTranslationProvider> logger)
    {
        _options = options.Value;
        _logger = logger;
        _httpClient = new HttpClient(
            new SocketsHttpHandler
            {
                PooledConnectionLifetime = TimeSpan.FromMinutes(2)
            },
            disposeHandler: true)
        {
            Timeout = TimeSpan.FromSeconds(15)
        };
        ActiveProviderName = ResolveActiveProvider(_options);
    }

    public string ActiveProviderName { get; }

    public bool IsConfigured => !string.Equals(ActiveProviderName, ProviderNone, StringComparison.Ordinal);

    public async Task<Result<IReadOnlyList<string>>> TranslateBatchAsync(
        IReadOnlyList<string> texts,
        string targetLanguage,
        CancellationToken cancellationToken = default)
    {
        if (texts.Count == 0)
        {
            return Result.Success<IReadOnlyList<string>>([]);
        }

        if (!IsConfigured)
        {
            return Result.Failure<IReadOnlyList<string>>(
                Error.Failure("Translation.NotConfigured", "No translation provider is configured."));
        }

        return ActiveProviderName switch
        {
            ProviderGoogleCloud => await TranslateWithGoogleCloudAsync(texts, targetLanguage, cancellationToken),
            ProviderGemini => await TranslateWithGeminiAsync(texts, targetLanguage, cancellationToken),
            _ => Result.Failure<IReadOnlyList<string>>(
                Error.Failure("Translation.NotConfigured", "No translation provider is configured."))
        };
    }

    public void Dispose()
    {
        _httpClient.Dispose();
    }

    private async Task<Result<IReadOnlyList<string>>> TranslateWithGoogleCloudAsync(
        IReadOnlyList<string> texts,
        string targetLanguage,
        CancellationToken cancellationToken)
    {
        var apiKey = _options.GoogleCloudApiKey;
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            return Result.Failure<IReadOnlyList<string>>(
                Error.Failure("Translation.NotConfigured", "Google Cloud Translation API key is missing."));
        }

        var endpoint = $"{GoogleCloudBaseUrl}?key={Uri.EscapeDataString(apiKey.Trim())}";
        var requestBody = new
        {
            q = texts,
            target = targetLanguage,
            format = "text"
        };

        try
        {
            using var response = await _httpClient.PostAsJsonAsync(endpoint, requestBody, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning(
                    "Google Cloud Translation request failed with status code {StatusCode}.",
                    (int)response.StatusCode);

                return Result.Failure<IReadOnlyList<string>>(
                    Error.Failure(
                        "Translation.GoogleCloudRequestFailed",
                        $"Google Cloud Translation failed with status code {(int)response.StatusCode}."));
            }

            var payload = await response.Content.ReadFromJsonAsync<GoogleTranslateResponse>(cancellationToken);
            var items = payload?.Data?.Translations;

            if (items is null || items.Count != texts.Count)
            {
                _logger.LogWarning("Google Cloud Translation returned an unexpected item count.");
                return Result.Failure<IReadOnlyList<string>>(
                    Error.Failure(
                        "Translation.GoogleCloudInvalidResponse",
                        "Google Cloud Translation returned an invalid response payload."));
            }

            var translated = new string[items.Count];
            for (var i = 0; i < items.Count; i++)
            {
                translated[i] = WebUtility.HtmlDecode(items[i].TranslatedText ?? string.Empty);
            }

            return Result.Success<IReadOnlyList<string>>(translated);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            _logger.LogWarning(
                "Google Cloud Translation request encountered {ExceptionType}.",
                ex.GetType().Name);

            return Result.Failure<IReadOnlyList<string>>(
                Error.Failure(
                    "Translation.GoogleCloudUnavailable",
                    "Google Cloud Translation request could not be completed."));
        }
    }

    private async Task<Result<IReadOnlyList<string>>> TranslateWithGeminiAsync(
        IReadOnlyList<string> texts,
        string targetLanguage,
        CancellationToken cancellationToken)
    {
        var apiKey = _options.GeminiApiKey;
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            return Result.Failure<IReadOnlyList<string>>(
                Error.Failure("Translation.NotConfigured", "Gemini API key is missing."));
        }

        var model = string.IsNullOrWhiteSpace(_options.GeminiModel)
            ? DefaultGeminiModel
            : _options.GeminiModel.Trim();

        var endpoint = $"{GeminiBaseUrl}/{Uri.EscapeDataString(model)}:generateContent?key={Uri.EscapeDataString(apiKey.Trim())}";
        var prompt = BuildGeminiPrompt(texts, targetLanguage);

        var requestBody = new
        {
            contents = new[]
            {
                new
                {
                    parts = new[]
                    {
                        new { text = prompt }
                    }
                }
            },
            generationConfig = new
            {
                temperature = 0.1,
                responseMimeType = "application/json"
            }
        };

        try
        {
            using var response = await _httpClient.PostAsJsonAsync(endpoint, requestBody, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning(
                    "Gemini translation request failed with status code {StatusCode}.",
                    (int)response.StatusCode);

                return Result.Failure<IReadOnlyList<string>>(
                    Error.Failure(
                        "Translation.GeminiRequestFailed",
                        $"Gemini translation failed with status code {(int)response.StatusCode}."));
            }

            var payload = await response.Content.ReadFromJsonAsync<GeminiGenerateContentResponse>(cancellationToken);
            var rawText = payload?.Candidates?.FirstOrDefault()?.Content?.Parts?.FirstOrDefault()?.Text;

            if (string.IsNullOrWhiteSpace(rawText))
            {
                _logger.LogWarning("Gemini translation returned an empty response payload.");
                return Result.Failure<IReadOnlyList<string>>(
                    Error.Failure(
                        "Translation.GeminiInvalidResponse",
                        "Gemini translation returned an empty response."));
            }

            var cleanedJson = StripJsonCodeFence(rawText);
            var translated = JsonSerializer.Deserialize<string[]>(cleanedJson);

            if (translated is null || translated.Length != texts.Count || translated.Any(item => item is null))
            {
                _logger.LogWarning("Gemini translation returned an unexpected array length or null items.");
                return Result.Failure<IReadOnlyList<string>>(
                    Error.Failure(
                        "Translation.GeminiInvalidResponse",
                        "Gemini translation returned an invalid JSON array."));
            }

            return Result.Success<IReadOnlyList<string>>(translated);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            _logger.LogWarning(
                "Gemini translation request encountered {ExceptionType}.",
                ex.GetType().Name);

            return Result.Failure<IReadOnlyList<string>>(
                Error.Failure(
                    "Translation.GeminiUnavailable",
                    "Gemini translation request could not be completed."));
        }
    }

    private static string ResolveActiveProvider(TranslationOptions options)
    {
        var hasGoogleCloud = !string.IsNullOrWhiteSpace(options.GoogleCloudApiKey);
        var hasGemini = !string.IsNullOrWhiteSpace(options.GeminiApiKey);
        var configured = options.Provider?.Trim();

        if (string.Equals(configured, ProviderGoogleCloud, StringComparison.OrdinalIgnoreCase))
        {
            return hasGoogleCloud ? ProviderGoogleCloud : ProviderNone;
        }

        if (string.Equals(configured, ProviderGemini, StringComparison.OrdinalIgnoreCase))
        {
            return hasGemini ? ProviderGemini : ProviderNone;
        }

        if (hasGoogleCloud)
        {
            return ProviderGoogleCloud;
        }

        return hasGemini ? ProviderGemini : ProviderNone;
    }

    private static string BuildGeminiPrompt(IReadOnlyList<string> texts, string targetLanguage)
    {
        var languageName = targetLanguage.Trim().ToLowerInvariant() switch
        {
            "az" => "Azerbaijani",
            "en" => "English",
            "ru" => "Russian",
            _ => targetLanguage
        };

        var serializedTexts = JsonSerializer.Serialize(texts);

        return $"Translate every string in the following JSON array accurately into the natural e-commerce form of {languageName}. " +
               "Preserve brand names, SKUs, numbers, and currency codes (AZN, USD). " +
               $"Return ONLY a JSON array of strings with the exact same length ({texts.Count}) and order:\n" +
               serializedTexts;
    }

    private static string StripJsonCodeFence(string rawText)
    {
        var trimmed = rawText.Trim();
        if (!trimmed.StartsWith("```", StringComparison.Ordinal))
        {
            return trimmed;
        }

        var firstNewLine = trimmed.IndexOf('\n');
        if (firstNewLine < 0)
        {
            return trimmed;
        }

        var withoutOpeningFence = trimmed[(firstNewLine + 1)..];
        var closingFenceIndex = withoutOpeningFence.LastIndexOf("```", StringComparison.Ordinal);
        return closingFenceIndex >= 0
            ? withoutOpeningFence[..closingFenceIndex].Trim()
            : withoutOpeningFence.Trim();
    }

    private sealed record GoogleTranslateResponse(
        [property: JsonPropertyName("data")] GoogleTranslateData? Data);

    private sealed record GoogleTranslateData(
        [property: JsonPropertyName("translations")] IReadOnlyList<GoogleTranslationItem>? Translations);

    private sealed record GoogleTranslationItem(
        [property: JsonPropertyName("translatedText")] string? TranslatedText);

    private sealed record GeminiGenerateContentResponse(
        [property: JsonPropertyName("candidates")] IReadOnlyList<GeminiCandidate>? Candidates);

    private sealed record GeminiCandidate(
        [property: JsonPropertyName("content")] GeminiContent? Content);

    private sealed record GeminiContent(
        [property: JsonPropertyName("parts")] IReadOnlyList<GeminiPart>? Parts);

    private sealed record GeminiPart(
        [property: JsonPropertyName("text")] string? Text);
}
