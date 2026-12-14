namespace HPS.Modules.Configuration.Application.Abstractions;

public interface ITranslationMemoryCache
{
    bool TryGetValue(string cacheKey, out string? translatedText);
    void Set(string cacheKey, string translatedText);
}
