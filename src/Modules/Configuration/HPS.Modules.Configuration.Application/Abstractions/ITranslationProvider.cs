using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface ITranslationProvider
{
    string ActiveProviderName { get; }
    bool IsConfigured { get; }
    Task<Result<IReadOnlyList<string>>> TranslateBatchAsync(
        IReadOnlyList<string> texts,
        string targetLanguage,
        CancellationToken cancellationToken = default);
}
