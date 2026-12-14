using HPS.Modules.Configuration.Domain.Entities;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface ITranslationEntryRepository
{
    Task<IReadOnlyList<TranslationEntry>> GetByHashesAndLanguageAsNoTrackingAsync(
        IReadOnlyCollection<string> sourceHashes,
        string targetLanguage,
        CancellationToken cancellationToken = default);

    Task SaveNewEntriesAsync(
        IReadOnlyList<TranslationEntry> entries,
        CancellationToken cancellationToken = default);
}
