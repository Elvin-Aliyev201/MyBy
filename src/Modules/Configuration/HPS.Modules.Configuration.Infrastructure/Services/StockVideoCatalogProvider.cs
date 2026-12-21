using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json.Serialization;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace HPS.Modules.Configuration.Infrastructure.Services;

internal sealed class StockVideoCatalogProvider : IStockVideoProvider, IDisposable
{
    private const string CacheKeyPrefix = "hps:studio:stock-videos:";
    private const string PexelsKeyPath = "Pexels:ApiKey";
    private const string PexelsVideoSearchUrl = "https://api.pexels.com/videos/search";
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(30);

    private static readonly IReadOnlyList<StockVideoItem> CuratedVideos =
    [
        new("vid-1", "https://videos.pexels.com/video-files/3209828/3209828-uhd_2560_1440_25fps.mp4", "https://images.pexels.com/videos/3209828/free-video-3209828.jpg?auto=compress&cs=tinysrgb&w=640", "Abstract flowing dark silk", "abstract", 12, "Pexels"),
        new("vid-2", "https://videos.pexels.com/video-files/3129671/3129671-uhd_2560_1440_30fps.mp4", "https://images.pexels.com/videos/3129671/free-video-3129671.jpg?auto=compress&cs=tinysrgb&w=640", "Minimal digital light grid", "tech", 15, "Pexels"),
        new("vid-3", "https://videos.pexels.com/video-files/5532774/5532774-uhd_2560_1440_25fps.mp4", "https://images.pexels.com/videos/5532774/free-video-5532774.jpg?auto=compress&cs=tinysrgb&w=640", "Modern retail boutique showcase", "commerce", 14, "Pexels"),
        new("vid-4", "https://videos.pexels.com/video-files/4114797/4114797-uhd_2560_1440_25fps.mp4", "https://images.pexels.com/videos/4114797/free-video-4114797.jpg?auto=compress&cs=tinysrgb&w=640", "Editorial fashion studio motion", "fashion", 10, "Pexels"),
        new("vid-5", "https://videos.pexels.com/video-files/3945144/3945144-uhd_2560_1440_25fps.mp4", "https://images.pexels.com/videos/3945144/free-video-3945144.jpg?auto=compress&cs=tinysrgb&w=640", "Minimal lifestyle workspace", "lifestyle", 16, "Pexels"),
        new("vid-6", "https://videos.pexels.com/video-files/3044474/3044474-uhd_2560_1440_25fps.mp4", "https://images.pexels.com/videos/3044474/free-video-3044474.jpg?auto=compress&cs=tinysrgb&w=640", "Golden particles ambient loop", "abstract", 18, "Pexels"),
        new("vid-7", "https://videos.pexels.com/video-files/5091624/5091624-uhd_2560_1440_25fps.mp4", "https://images.pexels.com/videos/5091624/free-video-5091624.jpg?auto=compress&cs=tinysrgb&w=640", "Minimalist product packaging table", "commerce", 11, "Pexels"),
        new("vid-8", "https://videos.pexels.com/video-files/2278095/2278095-uhd_2560_1440_30fps.mp4", "https://images.pexels.com/videos/2278095/free-video-2278095.jpg?auto=compress&cs=tinysrgb&w=640", "Sleek geometric studio neon", "tech", 13, "Pexels")
    ];

    private readonly IMemoryCache _cache;
    private readonly IConfiguration _configuration;
    private readonly ILogger<StockVideoCatalogProvider> _logger;
    private readonly HttpClient _httpClient;

    public StockVideoCatalogProvider(
        IMemoryCache cache,
        IConfiguration configuration,
        ILogger<StockVideoCatalogProvider> logger)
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

    public async Task<IReadOnlyList<StockVideoItem>> SearchAsync(
        string? search,
        string? category,
        CancellationToken cancellationToken = default)
    {
        var normalizedSearch = search?.Trim() ?? string.Empty;
        var normalizedCategory = category?.Trim().ToLowerInvariant() ?? string.Empty;
        var cacheKey = $"{CacheKeyPrefix}{normalizedCategory}:{normalizedSearch.ToLowerInvariant()}";

        if (_cache.TryGetValue(cacheKey, out IReadOnlyList<StockVideoItem>? cached) && cached is not null)
        {
            return cached;
        }

        var queryText = string.IsNullOrWhiteSpace(normalizedSearch) ? normalizedCategory : normalizedSearch;
        var pexelsKey = _configuration[PexelsKeyPath];
        IReadOnlyList<StockVideoItem>? remoteResults = null;

        if (!string.IsNullOrWhiteSpace(pexelsKey) && !string.IsNullOrWhiteSpace(queryText))
        {
            remoteResults = await SearchPexelsVideosAsync(pexelsKey.Trim(), queryText, normalizedCategory, cancellationToken);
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

    private async Task<IReadOnlyList<StockVideoItem>?> SearchPexelsVideosAsync(
        string apiKey,
        string query,
        string category,
        CancellationToken cancellationToken)
    {
        try
        {
            var url = $"{PexelsVideoSearchUrl}?query={Uri.EscapeDataString(query)}&per_page=12&orientation=landscape";
            using var request = new HttpRequestMessage(HttpMethod.Get, url);
            request.Headers.Authorization = new AuthenticationHeaderValue(apiKey);
            using var response = await _httpClient.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                return null;
            }

            var payload = await response.Content.ReadFromJsonAsync<PexelsVideoResponse>(cancellationToken);
            if (payload?.Videos is null || payload.Videos.Count == 0)
            {
                return null;
            }

            var items = new List<StockVideoItem>();
            foreach (var video in payload.Videos)
            {
                var bestFile = video.VideoFiles?
                    .Where(f => !string.IsNullOrWhiteSpace(f.Link) && string.Equals(f.FileType, "video/mp4", StringComparison.OrdinalIgnoreCase))
                    .OrderByDescending(f => f.Width ?? 0)
                    .FirstOrDefault();

                if (bestFile?.Link is null)
                {
                    continue;
                }

                items.Add(new StockVideoItem(
                    $"pexels-vid-{video.Id}",
                    bestFile.Link,
                    video.Image ?? string.Empty,
                    string.IsNullOrWhiteSpace(video.User?.Name) ? query : $"{query} — {video.User.Name}",
                    string.IsNullOrWhiteSpace(category) ? "all" : category,
                    video.Duration,
                    "Pexels"));
            }

            return items;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            _logger.LogWarning(ex, "Pexels video search failed for query {Query}", query);
            return null;
        }
    }

    private static IReadOnlyList<StockVideoItem> FilterCurated(string search, string category)
    {
        var query = CuratedVideos.AsEnumerable();
        if (!string.IsNullOrWhiteSpace(category) && !string.Equals(category, "all", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(v => string.Equals(v.Category, category, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            query = query.Where(v =>
                v.Title.Contains(search, StringComparison.OrdinalIgnoreCase) ||
                v.Category.Contains(search, StringComparison.OrdinalIgnoreCase));
        }

        var list = query.ToList();
        return list.Count > 0 ? list : CuratedVideos;
    }

    private sealed record PexelsVideoResponse(
        [property: JsonPropertyName("videos")] List<PexelsVideo>? Videos);

    private sealed record PexelsVideo(
        [property: JsonPropertyName("id")] long Id,
        [property: JsonPropertyName("duration")] int Duration,
        [property: JsonPropertyName("image")] string? Image,
        [property: JsonPropertyName("user")] PexelsUser? User,
        [property: JsonPropertyName("video_files")] List<PexelsVideoFile>? VideoFiles);

    private sealed record PexelsUser(
        [property: JsonPropertyName("name")] string? Name);

    private sealed record PexelsVideoFile(
        [property: JsonPropertyName("file_type")] string? FileType,
        [property: JsonPropertyName("width")] int? Width,
        [property: JsonPropertyName("link")] string? Link);
}
