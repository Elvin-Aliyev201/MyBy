using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HPS.Modules.Configuration.Infrastructure.Services;

internal sealed class GoogleFontsCatalogProvider : IFontCatalogProvider, IDisposable
{
    private const string CacheKey = "hps:studio:google-fonts-catalog";
    private const string ApiKeyConfigurationPath = "GoogleFonts:ApiKey";
    private const string GoogleFontsBaseUrl = "https://www.googleapis.com/webfonts/v1/webfonts";
    private const string SubsetLatinExt = "latin-ext";
    private const string SubsetCyrillic = "cyrillic";

    private static readonly TimeSpan CacheDuration = TimeSpan.FromHours(24);
    private static readonly string[] LatinLatinExt = ["latin", "latin-ext"];
    private static readonly string[] LatinLatinExtCyrillic = ["latin", "latin-ext", "cyrillic"];
    private static readonly string[] LatinOnly = ["latin"];

    private static readonly IReadOnlyList<FontCatalogItem> FallbackFonts =
    [
        CreateFallback("Inter", "sans-serif", [300, 400, 500, 600, 700, 800, 900], LatinLatinExtCyrillic),
        CreateFallback("Plus Jakarta Sans", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExt),
        CreateFallback("DM Sans", "sans-serif", [300, 400, 500, 600, 700], LatinLatinExt),
        CreateFallback("Manrope", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Outfit", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExt),
        CreateFallback("IBM Plex Sans", "sans-serif", [300, 400, 500, 600, 700], LatinLatinExtCyrillic),
        CreateFallback("Noto Sans", "sans-serif", [300, 400, 500, 600, 700, 800, 900], LatinLatinExtCyrillic),
        CreateFallback("Roboto", "sans-serif", [300, 400, 500, 700, 900], LatinLatinExtCyrillic),
        CreateFallback("Open Sans", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Montserrat", "sans-serif", [300, 400, 500, 600, 700, 800, 900], LatinLatinExtCyrillic),
        CreateFallback("Poppins", "sans-serif", [300, 400, 500, 600, 700, 800, 900], LatinLatinExt),
        CreateFallback("Raleway", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Nunito", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Nunito Sans", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Work Sans", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExt),
        CreateFallback("Rubik", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Source Sans 3", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Lato", "sans-serif", [300, 400, 700, 900], LatinLatinExt),
        CreateFallback("Jost", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Onest", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Geologica", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Mulish", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Figtree", "sans-serif", [300, 400, 500, 600, 700, 800], LatinLatinExt),
        CreateFallback("Instrument Sans", "sans-serif", [400, 500, 600, 700], LatinLatinExt),
        CreateFallback("Playfair Display", "serif", [400, 500, 600, 700, 800, 900], LatinLatinExtCyrillic),
        CreateFallback("Cormorant Garamond", "serif", [300, 400, 500, 600, 700], LatinLatinExtCyrillic),
        CreateFallback("Lora", "serif", [400, 500, 600, 700], LatinLatinExtCyrillic),
        CreateFallback("Merriweather", "serif", [300, 400, 700, 900], LatinLatinExtCyrillic),
        CreateFallback("Libre Baskerville", "serif", [400, 700], LatinLatinExt),
        CreateFallback("EB Garamond", "serif", [400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("PT Serif", "serif", [400, 700], LatinLatinExtCyrillic),
        CreateFallback("Noto Serif", "serif", [300, 400, 500, 600, 700], LatinLatinExtCyrillic),
        CreateFallback("Fraunces", "serif", [300, 400, 500, 600, 700, 800], LatinLatinExt),
        CreateFallback("Prata", "serif", [400], LatinLatinExtCyrillic),
        CreateFallback("Space Grotesk", "display", [300, 400, 500, 600, 700], LatinLatinExt),
        CreateFallback("Syne", "display", [400, 500, 600, 700, 800], LatinLatinExt),
        CreateFallback("Sora", "display", [300, 400, 500, 600, 700, 800], LatinLatinExt),
        CreateFallback("Unbounded", "display", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("Oswald", "display", [300, 400, 500, 600, 700], LatinLatinExtCyrillic),
        CreateFallback("Bebas Neue", "display", [400], LatinLatinExt),
        CreateFallback("Anton", "display", [400], LatinLatinExt),
        CreateFallback("Archivo Black", "display", [400], LatinLatinExt),
        CreateFallback("Bricolage Grotesque", "display", [300, 400, 500, 600, 700, 800], LatinLatinExt),
        CreateFallback("JetBrains Mono", "monospace", [300, 400, 500, 600, 700, 800], LatinLatinExtCyrillic),
        CreateFallback("IBM Plex Mono", "monospace", [300, 400, 500, 600, 700], LatinLatinExtCyrillic),
        CreateFallback("Fira Code", "monospace", [300, 400, 500, 600, 700], LatinLatinExtCyrillic),
        CreateFallback("Source Code Pro", "monospace", [300, 400, 500, 600, 700], LatinLatinExtCyrillic),
        CreateFallback("Space Mono", "monospace", [400, 700], LatinOnly)
    ];

    private readonly IMemoryCache _cache;
    private readonly IConfiguration _configuration;
    private readonly ILogger<GoogleFontsCatalogProvider> _logger;
    private readonly HttpClient _httpClient;
    private readonly SemaphoreSlim _refreshLock = new(1, 1);

    public GoogleFontsCatalogProvider(
        IMemoryCache cache,
        IConfiguration configuration,
        ILogger<GoogleFontsCatalogProvider> logger)
    {
        _cache = cache;
        _configuration = configuration;
        _logger = logger;
        _httpClient = new HttpClient(
            new SocketsHttpHandler
            {
                PooledConnectionLifetime = TimeSpan.FromMinutes(2)
            },
            disposeHandler: true)
        {
            Timeout = TimeSpan.FromSeconds(10)
        };
    }

    public async Task<IReadOnlyList<FontCatalogItem>> GetFontsAsync(CancellationToken cancellationToken = default)
    {
        if (_cache.TryGetValue(CacheKey, out IReadOnlyList<FontCatalogItem>? cached) && cached is not null)
        {
            return cached;
        }

        await _refreshLock.WaitAsync(cancellationToken);
        try
        {
            if (_cache.TryGetValue(CacheKey, out cached) && cached is not null)
            {
                return cached;
            }

            var fonts = await LoadFontsAsync(cancellationToken);
            _cache.Set(CacheKey, fonts, CacheDuration);
            return fonts;
        }
        finally
        {
            _refreshLock.Release();
        }
    }

    public void Dispose()
    {
        _httpClient.Dispose();
        _refreshLock.Dispose();
    }

    private async Task<IReadOnlyList<FontCatalogItem>> LoadFontsAsync(CancellationToken cancellationToken)
    {
        var apiKey = _configuration[ApiKeyConfigurationPath];
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            return FallbackFonts;
        }

        var endpoint = $"{GoogleFontsBaseUrl}?sort=popularity&key={Uri.EscapeDataString(apiKey.Trim())}";

        try
        {
            using var response = await _httpClient.GetAsync(endpoint, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning(
                    "Google Fonts catalog request failed with status code {StatusCode}. Using fallback font list.",
                    (int)response.StatusCode);
                return FallbackFonts;
            }

            var payload = await response.Content.ReadFromJsonAsync<GoogleFontsApiResponse>(cancellationToken);
            if (payload?.Items is null || payload.Items.Count == 0)
            {
                _logger.LogWarning("Google Fonts catalog response was empty. Using fallback font list.");
                return FallbackFonts;
            }

            var result = new List<FontCatalogItem>(payload.Items.Count);
            foreach (var item in payload.Items)
            {
                if (string.IsNullOrWhiteSpace(item.Family))
                {
                    continue;
                }

                var subsets = item.Subsets ?? [];
                var weights = ParseWeights(item.Variants);
                var supportsAzerbaijani = subsets.Any(s => string.Equals(s, SubsetLatinExt, StringComparison.OrdinalIgnoreCase));
                var supportsCyrillic = subsets.Any(s => string.Equals(s, SubsetCyrillic, StringComparison.OrdinalIgnoreCase));

                result.Add(new FontCatalogItem(
                    item.Family.Trim(),
                    string.IsNullOrWhiteSpace(item.Category) ? "sans-serif" : item.Category.Trim(),
                    weights,
                    subsets,
                    supportsAzerbaijani,
                    supportsCyrillic));
            }

            return result.Count > 0 ? result : FallbackFonts;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            _logger.LogWarning(
                "Google Fonts catalog request encountered {ExceptionType}. Using fallback font list.",
                ex.GetType().Name);
            return FallbackFonts;
        }
    }

    private static IReadOnlyList<int> ParseWeights(IReadOnlyList<string>? variants)
    {
        if (variants is null || variants.Count == 0)
        {
            return [400];
        }

        var weights = new SortedSet<int>();
        foreach (var variant in variants)
        {
            if (string.IsNullOrWhiteSpace(variant))
            {
                continue;
            }

            var normalized = variant.Trim().ToLowerInvariant();
            if (normalized is "regular" or "italic")
            {
                weights.Add(400);
                continue;
            }

            var digits = normalized.EndsWith("italic", StringComparison.Ordinal)
                ? normalized[..^6]
                : normalized;

            if (int.TryParse(digits, out var weight) && weight is >= 100 and <= 900)
            {
                weights.Add(weight);
            }
        }

        return weights.Count > 0 ? weights.ToList() : [400];
    }

    private static FontCatalogItem CreateFallback(
        string family,
        string category,
        IReadOnlyList<int> weights,
        IReadOnlyList<string> subsets) =>
        new(
            family,
            category,
            weights,
            subsets,
            subsets.Contains(SubsetLatinExt, StringComparer.OrdinalIgnoreCase),
            subsets.Contains(SubsetCyrillic, StringComparer.OrdinalIgnoreCase));

    private sealed record GoogleFontsApiResponse(
        [property: JsonPropertyName("items")] IReadOnlyList<GoogleFontApiItem>? Items);

    private sealed record GoogleFontApiItem(
        [property: JsonPropertyName("family")] string? Family,
        [property: JsonPropertyName("category")] string? Category,
        [property: JsonPropertyName("variants")] IReadOnlyList<string>? Variants,
        [property: JsonPropertyName("subsets")] IReadOnlyList<string>? Subsets);
}
