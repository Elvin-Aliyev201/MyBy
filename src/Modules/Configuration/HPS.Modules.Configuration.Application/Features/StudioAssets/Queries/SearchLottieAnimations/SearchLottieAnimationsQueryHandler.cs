using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.StudioAssets.Queries.SearchLottieAnimations;

public sealed class SearchLottieAnimationsQueryHandler(ILottieCatalogProvider lottieCatalogProvider)
    : IQueryHandler<SearchLottieAnimationsQuery, IReadOnlyList<LottieCatalogItem>>
{
    public async Task<Result<IReadOnlyList<LottieCatalogItem>>> HandleAsync(
        SearchLottieAnimationsQuery query,
        CancellationToken cancellationToken)
    {
        var result = await lottieCatalogProvider.SearchAsync(
            query.Search,
            query.Category,
            cancellationToken);

        return Result.Success(result);
    }
}
