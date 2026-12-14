using System.Security.Cryptography;
using System.Text;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Domain.Entities;

namespace HPS.Modules.Configuration.Application.Features.Translations.Commands.TranslateBatch;

public sealed class TranslateBatchCommandHandler(
    ITranslationMemoryCache memoryCache,
    ITranslationEntryRepository translationEntryRepository,
    ITranslationProvider translationProvider)
    : ICommandHandler<TranslateBatchCommand, TranslateBatchResponse>
{
    private const int MaxStoredTextLength = 2000;

    public async Task<Result<TranslateBatchResponse>> HandleAsync(
        TranslateBatchCommand command,
        CancellationToken cancellationToken)
    {
        var targetLanguage = command.TargetLanguage.Trim().ToLowerInvariant();
        var translations = new Dictionary<string, string>(StringComparer.Ordinal);
        var uniqueItems = new List<PendingTranslationItem>();
        var seenTrimmed = new Dictionary<string, PendingTranslationItem>(StringComparer.Ordinal);
        var rawToTrimmed = new List<(string Raw, string Trimmed)>();

        foreach (var rawText in command.Texts)
        {
            if (string.IsNullOrWhiteSpace(rawText))
            {
                translations[rawText] = string.Empty;
                continue;
            }

            var trimmed = rawText.Trim();
            rawToTrimmed.Add((rawText, trimmed));

            if (!seenTrimmed.ContainsKey(trimmed))
            {
                var hash = ComputeSha256Hex(trimmed);
                var item = new PendingTranslationItem(trimmed, hash, BuildCacheKey(targetLanguage, hash));
                seenTrimmed[trimmed] = item;
                uniqueItems.Add(item);
            }
        }

        var cacheHits = 0;
        var translatedCount = 0;
        var resolvedByTrimmed = new Dictionary<string, string>(StringComparer.Ordinal);
        var memoryMisses = new List<PendingTranslationItem>();

        foreach (var item in uniqueItems)
        {
            if (memoryCache.TryGetValue(item.CacheKey, out var cachedText) &&
                !string.IsNullOrWhiteSpace(cachedText))
            {
                resolvedByTrimmed[item.TrimmedText] = cachedText;
                cacheHits++;
            }
            else
            {
                memoryMisses.Add(item);
            }
        }

        var dbMisses = new List<PendingTranslationItem>();
        if (memoryMisses.Count > 0)
        {
            var hashes = memoryMisses.Select(m => m.SourceHash).ToArray();
            var dbEntries = await translationEntryRepository.GetByHashesAndLanguageAsNoTrackingAsync(
                hashes,
                targetLanguage,
                cancellationToken);

            var dbByHash = dbEntries.ToDictionary(e => e.SourceHash, e => e.TranslatedText, StringComparer.Ordinal);

            foreach (var item in memoryMisses)
            {
                if (dbByHash.TryGetValue(item.SourceHash, out var persistedText) &&
                    !string.IsNullOrWhiteSpace(persistedText))
                {
                    resolvedByTrimmed[item.TrimmedText] = persistedText;
                    memoryCache.Set(item.CacheKey, persistedText);
                    cacheHits++;
                }
                else
                {
                    dbMisses.Add(item);
                }
            }
        }

        if (dbMisses.Count > 0)
        {
            if (translationProvider.IsConfigured)
            {
                var textsToTranslate = dbMisses.Select(m => m.TrimmedText).ToArray();
                var providerResult = await translationProvider.TranslateBatchAsync(
                    textsToTranslate,
                    targetLanguage,
                    cancellationToken);

                if (providerResult.IsSuccess && providerResult.Value.Count == dbMisses.Count)
                {
                    var newEntries = new List<TranslationEntry>();
                    var providerName = translationProvider.ActiveProviderName;

                    for (var i = 0; i < dbMisses.Count; i++)
                    {
                        var item = dbMisses[i];
                        var translated = providerResult.Value[i];

                        if (string.IsNullOrWhiteSpace(translated))
                        {
                            resolvedByTrimmed[item.TrimmedText] = item.TrimmedText;
                            continue;
                        }

                        var normalizedTranslated = translated.Trim();
                        resolvedByTrimmed[item.TrimmedText] = normalizedTranslated;
                        translatedCount++;

                        if (item.TrimmedText.Length <= MaxStoredTextLength &&
                            normalizedTranslated.Length <= MaxStoredTextLength)
                        {
                            newEntries.Add(TranslationEntry.Create(
                                item.SourceHash,
                                item.TrimmedText,
                                targetLanguage,
                                normalizedTranslated,
                                providerName));
                            memoryCache.Set(item.CacheKey, normalizedTranslated);
                        }
                    }

                    if (newEntries.Count > 0)
                    {
                        await translationEntryRepository.SaveNewEntriesAsync(newEntries, cancellationToken);
                    }
                }
                else
                {
                    ApplyOriginalFallbacks(dbMisses, resolvedByTrimmed);
                }
            }
            else
            {
                ApplyOriginalFallbacks(dbMisses, resolvedByTrimmed);
            }
        }

        foreach (var (raw, trimmed) in rawToTrimmed)
        {
            translations[raw] = resolvedByTrimmed.TryGetValue(trimmed, out var resolved)
                ? resolved
                : trimmed;
        }

        return new TranslateBatchResponse(
            targetLanguage,
            translationProvider.ActiveProviderName,
            cacheHits,
            translatedCount,
            translations);
    }

    private static void ApplyOriginalFallbacks(
        IReadOnlyList<PendingTranslationItem> misses,
        IDictionary<string, string> resolvedByTrimmed)
    {
        foreach (var item in misses)
        {
            resolvedByTrimmed[item.TrimmedText] = item.TrimmedText;
        }
    }

    private static string ComputeSha256Hex(string text) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(text)));

    private static string BuildCacheKey(string targetLanguage, string sourceHash) =>
        $"tr:{targetLanguage}:{sourceHash}";

    private sealed record PendingTranslationItem(string TrimmedText, string SourceHash, string CacheKey);
}
