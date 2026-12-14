using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Configuration.Domain.Entities;

public sealed class TranslationEntry : Entity, IAuditableEntity
{
    private TranslationEntry()
    {
    }

    private TranslationEntry(
        Guid id,
        string sourceHash,
        string sourceText,
        string targetLanguage,
        string translatedText,
        string provider)
        : base(id)
    {
        SourceHash = sourceHash;
        SourceText = sourceText;
        TargetLanguage = targetLanguage;
        TranslatedText = translatedText;
        Provider = provider;
    }

    public string SourceHash { get; private set; } = string.Empty;
    public string SourceText { get; private set; } = string.Empty;
    public string TargetLanguage { get; private set; } = string.Empty;
    public string TranslatedText { get; private set; } = string.Empty;
    public string Provider { get; private set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static TranslationEntry Create(
        string sourceHash,
        string sourceText,
        string targetLanguage,
        string translatedText,
        string provider)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(sourceHash);
        ArgumentException.ThrowIfNullOrWhiteSpace(sourceText);
        ArgumentException.ThrowIfNullOrWhiteSpace(targetLanguage);
        ArgumentException.ThrowIfNullOrWhiteSpace(translatedText);
        ArgumentException.ThrowIfNullOrWhiteSpace(provider);

        return new TranslationEntry(
            Guid.NewGuid(),
            sourceHash.Trim(),
            sourceText.Trim(),
            targetLanguage.Trim().ToLowerInvariant(),
            translatedText.Trim(),
            provider.Trim());
    }
}
