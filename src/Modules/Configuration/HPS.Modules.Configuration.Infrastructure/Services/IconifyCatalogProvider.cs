using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;

namespace HPS.Modules.Configuration.Infrastructure.Services;

internal sealed class IconifyCatalogProvider : IIconCatalogProvider, IDisposable
{
    private const string CacheKeyPrefix = "hps:studio:iconify:";
    private const string IconifySearchBaseUrl = "https://api.iconify.design/search";
    private const string IconifySvgBaseUrl = "https://api.iconify.design";
    private const int MinLimit = 1;
    private const int MaxLimit = 60;

    private static readonly TimeSpan CacheDuration = TimeSpan.FromHours(1);
    private static readonly string[] AllowedPrefixes = ["lucide", "ph", "tabler", "heroicons"];
    private static readonly HashSet<string> AllowedPrefixSet = new(AllowedPrefixes, StringComparer.OrdinalIgnoreCase);

    private static readonly IReadOnlyList<IconCatalogItem> CuratedIcons =
    [
        CreateItem("lucide", "shopping-bag"),
        CreateItem("lucide", "shopping-cart"),
        CreateItem("lucide", "credit-card"),
        CreateItem("lucide", "truck"),
        CreateItem("lucide", "package"),
        CreateItem("lucide", "shield-check"),
        CreateItem("lucide", "award"),
        CreateItem("lucide", "badge-percent"),
        CreateItem("lucide", "tag"),
        CreateItem("lucide", "gift"),
        CreateItem("lucide", "heart"),
        CreateItem("lucide", "star"),
        CreateItem("lucide", "sparkles"),
        CreateItem("lucide", "zap"),
        CreateItem("lucide", "flame"),
        CreateItem("lucide", "clock"),
        CreateItem("lucide", "headphones"),
        CreateItem("lucide", "phone"),
        CreateItem("lucide", "mail"),
        CreateItem("lucide", "map-pin"),
        CreateItem("lucide", "globe"),
        CreateItem("lucide", "search"),
        CreateItem("lucide", "sliders-horizontal"),
        CreateItem("lucide", "rotate-ccw"),
        CreateItem("lucide", "lock"),
        CreateItem("lucide", "check-circle-2"),
        CreateItem("lucide", "leaf"),
        CreateItem("lucide", "store"),
        CreateItem("ph", "shopping-bag-light"),
        CreateItem("ph", "seal-check"),
        CreateItem("ph", "package"),
        CreateItem("ph", "truck"),
        CreateItem("ph", "credit-card"),
        CreateItem("ph", "percent"),
        CreateItem("tabler", "truck-delivery"),
        CreateItem("tabler", "discount-2"),
        CreateItem("tabler", "rosette-discount-check"),
        CreateItem("tabler", "world"),
        CreateItem("heroicons", "shield-check"),
        CreateItem("heroicons", "sparkles"),
        CreateItem("heroicons", "gift")
    ];

    private readonly IMemoryCache _cache;
    private readonly ILogger<IconifyCatalogProvider> _logger;
    private readonly HttpClient _httpClient;

    public IconifyCatalogProvider(
        IMemoryCache cache,
        ILogger<IconifyCatalogProvider> logger)
    {
        _cache = cache;
        _logger = logger;
        _httpClient = new HttpClient(
            new SocketsHttpHandler
            {
                PooledConnectionLifetime = TimeSpan.FromMinutes(2)
            },
            disposeHandler: true)
        {
            Timeout = TimeSpan.FromSeconds(8)
        };
    }

    public async Task<IReadOnlyList<IconCatalogItem>> SearchAsync(
        string? search,
        string? prefix,
        int limit,
        CancellationToken cancellationToken = default)
    {
        var clampedLimit = Math.Clamp(limit, MinLimit, MaxLimit);
        var normalizedPrefix = NormalizePrefix(prefix);
        var normalizedSearch = search?.Trim() ?? string.Empty;

        if (string.IsNullOrWhiteSpace(normalizedSearch))
        {
            return FilterCurated(null, normalizedPrefix, clampedLimit);
        }

        var cacheKey = $"{CacheKeyPrefix}{normalizedPrefix ?? "all"}:{clampedLimit}:{normalizedSearch.ToLowerInvariant()}";
        if (_cache.TryGetValue(cacheKey, out IReadOnlyList<IconCatalogItem>? cached) && cached is not null)
        {
            return cached;
        }

        var prefixesParam = normalizedPrefix ?? string.Join(',', AllowedPrefixes);
        var endpoint = $"{IconifySearchBaseUrl}?query={Uri.EscapeDataString(normalizedSearch)}&limit={clampedLimit}&prefixes={Uri.EscapeDataString(prefixesParam)}";

        try
        {
            using var response = await _httpClient.GetAsync(endpoint, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning(
                    "Iconify search request failed with status code {StatusCode}. Using curated fallback.",
                    (int)response.StatusCode);
                return FilterCurated(normalizedSearch, normalizedPrefix, clampedLimit);
            }

            var payload = await response.Content.ReadFromJsonAsync<IconifySearchResponse>(cancellationToken);
            if (payload?.Icons is null || payload.Icons.Count == 0)
            {
                var emptyFallback = FilterCurated(normalizedSearch, normalizedPrefix, clampedLimit);
                _cache.Set(cacheKey, emptyFallback, CacheDuration);
                return emptyFallback;
            }

            var items = new List<IconCatalogItem>(payload.Icons.Count);
            foreach (var rawIcon in payload.Icons)
            {
                var parsed = ParseIconId(rawIcon);
                if (parsed is not null)
                {
                    items.Add(parsed);
                }
            }

            IReadOnlyList<IconCatalogItem> result = items.Count > 0
                ? items.Take(clampedLimit).ToList()
                : FilterCurated(normalizedSearch, normalizedPrefix, clampedLimit);

            _cache.Set(cacheKey, result, CacheDuration);
            return result;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            _logger.LogWarning(
                "Iconify search request encountered {ExceptionType}. Using curated fallback.",
                ex.GetType().Name);
            return FilterCurated(normalizedSearch, normalizedPrefix, clampedLimit);
        }
    }

    public void Dispose()
    {
        _httpClient.Dispose();
    }

    private static string? NormalizePrefix(string? prefix)
    {
        if (string.IsNullOrWhiteSpace(prefix))
        {
            return null;
        }

        var trimmed = prefix.Trim().ToLowerInvariant();
        return AllowedPrefixSet.Contains(trimmed) ? trimmed : null;
    }

    private static IReadOnlyList<IconCatalogItem> FilterCurated(string? search, string? prefix, int limit)
    {
        IEnumerable<IconCatalogItem> filtered = CuratedIcons;

        if (!string.IsNullOrWhiteSpace(prefix))
        {
            filtered = filtered.Where(item => string.Equals(item.Prefix, prefix, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            filtered = filtered.Where(item =>
                item.Id.Contains(search, StringComparison.OrdinalIgnoreCase) ||
                item.Name.Contains(search, StringComparison.OrdinalIgnoreCase));
        }

        return filtered.Take(limit).ToList();
    }

    private static IconCatalogItem? ParseIconId(string? rawId)
    {
        if (string.IsNullOrWhiteSpace(rawId))
        {
            return null;
        }

        var separatorIndex = rawId.IndexOf(':');
        if (separatorIndex <= 0 || separatorIndex >= rawId.Length - 1)
        {
            return null;
        }

        var prefix = rawId[..separatorIndex].Trim().ToLowerInvariant();
        var name = rawId[(separatorIndex + 1)..].Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(prefix) || string.IsNullOrWhiteSpace(name))
        {
            return null;
        }

        return CreateItem(prefix, name);
    }

    private static IconCatalogItem CreateItem(string prefix, string name) =>
        new(
            $"{prefix}:{name}",
            prefix,
            name,
            $"{IconifySvgBaseUrl}/{prefix}/{name}.svg");

    private sealed record IconifySearchResponse(
        [property: JsonPropertyName("icons")] IReadOnlyList<string>? Icons);
}
