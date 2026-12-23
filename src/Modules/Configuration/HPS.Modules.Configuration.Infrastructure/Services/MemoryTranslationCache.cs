using HPS.Modules.Configuration.Application.Abstractions;
using Microsoft.Extensions.Caching.Memory;

namespace HPS.Modules.Configuration.Infrastructure.Services;

internal sealed class MemoryTranslationCache(IMemoryCache memoryCache) : ITranslationMemoryCache
{
    private const string KeyPrefix = "tr:";

    private static readonly MemoryCacheEntryOptions EntryOptions = new()
    {
        SlidingExpiration = TimeSpan.FromMinutes(30),
        AbsoluteExpirationRelativeToNow = TimeSpan.FromHours(6)
    };

    public bool TryGetValue(string cacheKey, out string? translatedText)
    {
        var fullKey = NormalizeKey(cacheKey);
        return memoryCache.TryGetValue(fullKey, out translatedText);
    }

    public void Set(string cacheKey, string translatedText)
    {
        var fullKey = NormalizeKey(cacheKey);
        memoryCache.Set(fullKey, translatedText, EntryOptions);
    }

    private static string NormalizeKey(string cacheKey) =>
        cacheKey.StartsWith(KeyPrefix, StringComparison.Ordinal)
            ? cacheKey
            : string.Concat(KeyPrefix, cacheKey);
}
