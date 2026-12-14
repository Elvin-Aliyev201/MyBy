using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Translations.Queries.GetTranslationStatus;

internal sealed class GetTranslationStatusQueryHandler(ITranslationProvider translationProvider)
    : IQueryHandler<GetTranslationStatusQuery, TranslationStatusResponse>
{
    public Task<Result<TranslationStatusResponse>> HandleAsync(
        GetTranslationStatusQuery query,
        CancellationToken cancellationToken)
    {
        var response = new TranslationStatusResponse(
            translationProvider.ActiveProviderName,
            translationProvider.IsConfigured,
            TranslationConstants.SupportedLanguages);

        return Task.FromResult(Result.Success(response));
    }
}
