using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Repositories;

internal sealed class TranslationEntryRepository(ConfigurationDbContext dbContext) : ITranslationEntryRepository
{
    public async Task<IReadOnlyList<TranslationEntry>> GetByHashesAndLanguageAsNoTrackingAsync(
        IReadOnlyCollection<string> sourceHashes,
        string targetLanguage,
        CancellationToken cancellationToken = default)
    {
        if (sourceHashes.Count == 0)
        {
            return [];
        }

        var normalizedLanguage = targetLanguage.Trim().ToLowerInvariant();
        var hashes = sourceHashes.Distinct(StringComparer.Ordinal).ToArray();

        return await dbContext.TranslationEntries
            .AsNoTracking()
            .Where(e => e.TargetLanguage == normalizedLanguage && hashes.Contains(e.SourceHash))
            .ToListAsync(cancellationToken);
    }

    public async Task SaveNewEntriesAsync(
        IReadOnlyList<TranslationEntry> entries,
        CancellationToken cancellationToken = default)
    {
        if (entries.Count == 0)
        {
            return;
        }

        var pendingEntries = new List<TranslationEntry>();

        foreach (var languageGroup in entries.GroupBy(e => e.TargetLanguage, StringComparer.Ordinal))
        {
            var groupEntries = languageGroup
                .GroupBy(e => e.SourceHash, StringComparer.Ordinal)
                .Select(g => g.First())
                .ToList();

            var hashes = groupEntries.Select(e => e.SourceHash).ToArray();
            var existingHashes = await dbContext.TranslationEntries
                .AsNoTracking()
                .Where(e => e.TargetLanguage == languageGroup.Key && hashes.Contains(e.SourceHash))
                .Select(e => e.SourceHash)
                .ToListAsync(cancellationToken);

            var existingSet = existingHashes.ToHashSet(StringComparer.Ordinal);

            foreach (var entry in groupEntries)
            {
                if (!existingSet.Contains(entry.SourceHash))
                {
                    pendingEntries.Add(entry);
                }
            }
        }

        if (pendingEntries.Count == 0)
        {
            return;
        }

        await dbContext.TranslationEntries.AddRangeAsync(pendingEntries, cancellationToken);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            foreach (var entry in pendingEntries)
            {
                dbContext.Entry(entry).State = EntityState.Detached;
            }
        }
    }
}
