using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HPS.Modules.Configuration.Infrastructure.Services;

internal sealed class StockPhotoCatalogProvider : IStockPhotoProvider, IDisposable
{
    private const string CacheKeyPrefix = "hps:studio:stock-photos:";
    private const string UnsplashKeyPath = "Unsplash:AccessKey";
    private const string PexelsKeyPath = "Pexels:ApiKey";
    private const string UnsplashSearchUrl = "https://api.unsplash.com/search/photos";
    private const string PexelsSearchUrl = "https://api.pexels.com/v1/search";
    private const int ResultsPerPage = 24;

    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(30);

    private static readonly IReadOnlyList<StockPhotoItem> CuratedPhotos =
    [
        CreateCurated("el-1", "1505740420928-5e560c06d30e", "Studio headphones on yellow background", "C D-X", "electronics"),
        CreateCurated("el-2", "1523275335684-37898b6baf30", "Minimalist wristwatch product shot", "Rachit Tank", "electronics"),
        CreateCurated("el-3", "1546868871-7041f2a55e12", "Modern smartwatch floating closeup", "Daniel Korpai", "electronics"),
        CreateCurated("el-4", "1517336714731-489689fd1ca8", "Sleek laptop on minimalist desk", "Dmitry Chernyshov", "electronics"),
        CreateCurated("fa-1", "1542291026-7eec264c27ff", "Red athletic sneaker side profile", "Domino Studio", "fashion"),
        CreateCurated("fa-2", "1551028719-00167b16eac5", "Classic leather jacket editorial", "Caio Coelho", "fashion"),
        CreateCurated("fa-3", "1591561954557-26941169b49e", "Structured leather handbag studio", "Laura Chouette", "fashion"),
        CreateCurated("fa-4", "1490481651871-ab68de25d43d", "Curated minimalist clothing rack", "Burgess Milner", "fashion"),
        CreateCurated("be-1", "1620916566398-39f1143ab7be", "Amber skincare dropper serum bottle", "Mathilde Langevin", "beauty"),
        CreateCurated("be-2", "1596462502278-27bfdc403348", "Luxury cosmetic flat lay arrangement", "Ashley Piszek", "beauty"),
        CreateCurated("be-3", "1541643600914-78b084683601", "Signature perfume bottle with soft light", "Laura Chouette", "beauty"),
        CreateCurated("be-4", "1556228578-0d85b1a4d571", "Botanical cream jar skincare editorial", "Curology", "beauty"),
        CreateCurated("ho-1", "1555041469-a586c61ea9bc", "Modern emerald velvet sofa interior", "Phillip Goldsberry", "home"),
        CreateCurated("ho-2", "1507473885765-e6ed057f782c", "Warm minimalist architectural desk lamp", "Jean-Philippe Delberghe", "home"),
        CreateCurated("ho-3", "1578749556568-bc2c40e68b61", "Handcrafted ceramic vases on shelf", "Tom Crew", "home"),
        CreateCurated("ho-4", "1616486338812-3dadae4b4ace", "Scandinavian living room warm tones", "Spacejoy", "home"),
        CreateCurated("mi-1", "1494438639946-1ebd1d20bf85", "Minimal geometric chair and shadow", "Pierre Chatel-Innocenti", "minimal"),
        CreateCurated("mi-2", "1513519245088-0e12902e5a38", "Neutral minimalist wall art interior", "Sven Brandsma", "minimal"),
        CreateCurated("mi-3", "1505691938895-1758d7feb511", "Clean architectural studio workspace", "Bench Accounting", "minimal"),
        CreateCurated("mi-4", "1526170375885-4d8ecf77b99f", "Vintage instant camera on white", "Eniko Kis", "minimal"),
        CreateCurated("li-1", "1441986300917-64674bd600d8", "Contemporary boutique retail interior", "Clark Street Mercantile", "lifestyle"),
        CreateCurated("li-2", "1483985988355-763728e1935b", "Shopper carrying curated bags outdoors", "freestocks", "lifestyle"),
        CreateCurated("li-3", "1511556532299-8f662fc26c06", "Athletic sneakers outdoor lifestyle shot", "Joseph Barrientos", "lifestyle"),
        CreateCurated("li-4", "1495474472287-4d71bcdd2085", "Artisan coffee table morning lifestyle", "Nathan Dumlao", "lifestyle"),
        CreateCurated("ba-1", "1607082348824-0a96f2a4b9da", "Wide seasonal sale hero banner", "Artem Beliaikin", "banner"),
        CreateCurated("ba-2", "1441984904996-e0b6ba687e04", "Wide modern fashion showroom banner", "Artem Beliaikin", "banner"),
        CreateCurated("ba-3", "1519389950473-47ba0277781c", "Wide creative workspace tech banner", "Marvin Meyer", "banner"),
        CreateCurated("ba-4", "1522204523234-8729aa6e3d5f", "Wide studio flat lay commerce banner", "Bench Accounting", "banner")
    ];

    private readonly IMemoryCache _cache;
    private readonly IConfiguration _configuration;
    private readonly ILogger<StockPhotoCatalogProvider> _logger;
    private readonly HttpClient _httpClient;

    public StockPhotoCatalogProvider(
        IMemoryCache cache,
        IConfiguration configuration,
        ILogger<StockPhotoCatalogProvider> logger)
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

    public async Task<IReadOnlyList<StockPhotoItem>> SearchAsync(
        string? search,
        string? category,
        int page,
        CancellationToken cancellationToken = default)
    {
        var normalizedPage = Math.Max(page, 1);
        var normalizedSearch = search?.Trim() ?? string.Empty;
        var normalizedCategory = category?.Trim().ToLowerInvariant() ?? string.Empty;

        var cacheKey = $"{CacheKeyPrefix}{normalizedCategory}:{normalizedPage}:{normalizedSearch.ToLowerInvariant()}";
        if (_cache.TryGetValue(cacheKey, out IReadOnlyList<StockPhotoItem>? cached) && cached is not null)
        {
            return cached;
        }

        var queryText = BuildEffectiveQuery(normalizedSearch, normalizedCategory);
        var unsplashKey = _configuration[UnsplashKeyPath];
        var pexelsKey = _configuration[PexelsKeyPath];

        IReadOnlyList<StockPhotoItem>? remoteResults = null;
        if (!string.IsNullOrWhiteSpace(unsplashKey) && !string.IsNullOrWhiteSpace(queryText))
        {
            remoteResults = await SearchUnsplashAsync(unsplashKey.Trim(), queryText, normalizedCategory, normalizedPage, cancellationToken);
        }
        else if (!string.IsNullOrWhiteSpace(pexelsKey) && !string.IsNullOrWhiteSpace(queryText))
        {
            remoteResults = await SearchPexelsAsync(pexelsKey.Trim(), queryText, normalizedCategory, normalizedPage, cancellationToken);
        }

        var result = remoteResults is { Count: > 0 }
            ? remoteResults
            : FilterCurated(normalizedSearch, normalizedCategory);

        _cache.Set(cacheKey, result, CacheDuration);
        return result;
    }

    public void Dispose()
    {
        _httpClient.Dispose();
    }

    private async Task<IReadOnlyList<StockPhotoItem>?> SearchUnsplashAsync(
        string accessKey,
        string query,
        string category,
        int page,
        CancellationToken cancellationToken)
    {
        var endpoint = $"{UnsplashSearchUrl}?query={Uri.EscapeDataString(query)}&per_page={ResultsPerPage}&page={page}";
        using var request = new HttpRequestMessage(HttpMethod.Get, endpoint);
        request.Headers.Authorization = new AuthenticationHeaderValue("Client-ID", accessKey);

        try
        {
            using var response = await _httpClient.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Unsplash search failed with status code {StatusCode}. Using curated fallback.", (int)response.StatusCode);
                return null;
            }

            var payload = await response.Content.ReadFromJsonAsync<UnsplashSearchResponse>(cancellationToken);
            if (payload?.Results is null || payload.Results.Count == 0)
            {
                return null;
            }

            var items = new List<StockPhotoItem>(payload.Results.Count);
            foreach (var photo in payload.Results)
            {
                if (string.IsNullOrWhiteSpace(photo.Id) || string.IsNullOrWhiteSpace(photo.Urls?.Regular))
                {
                    continue;
                }

                items.Add(new StockPhotoItem(
                    photo.Id,
                    photo.Urls.Regular,
                    string.IsNullOrWhiteSpace(photo.Urls.Small) ? photo.Urls.Regular : photo.Urls.Small,
                    string.IsNullOrWhiteSpace(photo.AltDescription) ? query : photo.AltDescription,
                    string.IsNullOrWhiteSpace(photo.User?.Name) ? "Unsplash" : photo.User.Name,
                    "unsplash",
                    string.IsNullOrWhiteSpace(category) ? "all" : category));
            }

            return items;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            _logger.LogWarning("Unsplash search encountered {ExceptionType}. Using curated fallback.", ex.GetType().Name);
            return null;
        }
    }

    private async Task<IReadOnlyList<StockPhotoItem>?> SearchPexelsAsync(
        string apiKey,
        string query,
        string category,
        int page,
        CancellationToken cancellationToken)
    {
        var endpoint = $"{PexelsSearchUrl}?query={Uri.EscapeDataString(query)}&per_page={ResultsPerPage}&page={page}";
        using var request = new HttpRequestMessage(HttpMethod.Get, endpoint);
        request.Headers.TryAddWithoutValidation("Authorization", apiKey);

        try
        {
            using var response = await _httpClient.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Pexels search failed with status code {StatusCode}. Using curated fallback.", (int)response.StatusCode);
                return null;
            }

            var payload = await response.Content.ReadFromJsonAsync<PexelsSearchResponse>(cancellationToken);
            if (payload?.Photos is null || payload.Photos.Count == 0)
            {
                return null;
            }

            var items = new List<StockPhotoItem>(payload.Photos.Count);
            foreach (var photo in payload.Photos)
            {
                if (photo.Id <= 0 || string.IsNullOrWhiteSpace(photo.Src?.Large))
                {
                    continue;
                }

                items.Add(new StockPhotoItem(
                    photo.Id.ToString(),
                    photo.Src.Large,
                    string.IsNullOrWhiteSpace(photo.Src.Medium) ? photo.Src.Large : photo.Src.Medium,
                    string.IsNullOrWhiteSpace(photo.Alt) ? query : photo.Alt,
                    string.IsNullOrWhiteSpace(photo.Photographer) ? "Pexels" : photo.Photographer,
                    "pexels",
                    string.IsNullOrWhiteSpace(category) ? "all" : category));
            }

            return items;
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            _logger.LogWarning("Pexels search encountered {ExceptionType}. Using curated fallback.", ex.GetType().Name);
            return null;
        }
    }

    private static string BuildEffectiveQuery(string search, string category)
    {
        if (!string.IsNullOrWhiteSpace(search))
        {
            return search;
        }

        return string.IsNullOrWhiteSpace(category) || string.Equals(category, "all", StringComparison.OrdinalIgnoreCase)
            ? string.Empty
            : category;
    }

    private static IReadOnlyList<StockPhotoItem> FilterCurated(string search, string category)
    {
        IEnumerable<StockPhotoItem> filtered = CuratedPhotos;

        if (!string.IsNullOrWhiteSpace(category) && !string.Equals(category, "all", StringComparison.OrdinalIgnoreCase))
        {
            filtered = filtered.Where(item => string.Equals(item.Category, category, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            filtered = filtered.Where(item =>
                item.Alt.Contains(search, StringComparison.OrdinalIgnoreCase) ||
                item.Category.Contains(search, StringComparison.OrdinalIgnoreCase) ||
                item.Photographer.Contains(search, StringComparison.OrdinalIgnoreCase));
        }

        return filtered.ToList();
    }

    private static StockPhotoItem CreateCurated(string id, string photoId, string alt, string photographer, string category) =>
        new(
            id,
            $"https://images.unsplash.com/photo-{photoId}?auto=format&fit=crop&w=1400&q=85",
            $"https://images.unsplash.com/photo-{photoId}?auto=format&fit=crop&w=480&q=75",
            alt,
            photographer,
            "curated",
            category);

    private sealed record UnsplashSearchResponse(
        [property: JsonPropertyName("results")] IReadOnlyList<UnsplashPhoto>? Results);

    private sealed record UnsplashPhoto(
        [property: JsonPropertyName("id")] string? Id,
        [property: JsonPropertyName("alt_description")] string? AltDescription,
        [property: JsonPropertyName("urls")] UnsplashUrls? Urls,
        [property: JsonPropertyName("user")] UnsplashUser? User);

    private sealed record UnsplashUrls(
        [property: JsonPropertyName("regular")] string? Regular,
        [property: JsonPropertyName("small")] string? Small);

    private sealed record UnsplashUser(
        [property: JsonPropertyName("name")] string? Name);

    private sealed record PexelsSearchResponse(
        [property: JsonPropertyName("photos")] IReadOnlyList<PexelsPhoto>? Photos);

    private sealed record PexelsPhoto(
        [property: JsonPropertyName("id")] long Id,
        [property: JsonPropertyName("alt")] string? Alt,
        [property: JsonPropertyName("photographer")] string? Photographer,
        [property: JsonPropertyName("src")] PexelsSrc? Src);

    private sealed record PexelsSrc(
        [property: JsonPropertyName("large")] string? Large,
        [property: JsonPropertyName("medium")] string? Medium);
}
