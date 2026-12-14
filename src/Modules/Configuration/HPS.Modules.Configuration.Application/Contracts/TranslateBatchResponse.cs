namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record TranslateBatchResponse(
    string TargetLanguage,
    string Provider,
    int CacheHits,
    int TranslatedCount,
    IReadOnlyDictionary<string, string> Translations);
