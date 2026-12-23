using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.StudioAssets.Queries.SearchStockPhotos;

public sealed class SearchStockPhotosQueryHandler(IStockPhotoProvider stockPhotoProvider)
    : IQueryHandler<SearchStockPhotosQuery, IReadOnlyList<StockPhotoItem>>
{
    private const int DefaultPage = 1;

    public async Task<Result<IReadOnlyList<StockPhotoItem>>> HandleAsync(
        SearchStockPhotosQuery query,
        CancellationToken cancellationToken)
    {
        var page = Math.Max(query.Page ?? DefaultPage, 1);
        var result = await stockPhotoProvider.SearchAsync(
            query.Search,
            query.Category,
            page,
            cancellationToken);

        return Result.Success(result);
    }
}
