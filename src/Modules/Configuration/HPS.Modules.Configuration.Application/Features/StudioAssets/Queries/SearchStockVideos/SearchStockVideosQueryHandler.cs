using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.StudioAssets.Queries.SearchStockVideos;

public sealed class SearchStockVideosQueryHandler(IStockVideoProvider provider)
    : IQueryHandler<SearchStockVideosQuery, IReadOnlyList<StockVideoItem>>
{
    public async Task<Result<IReadOnlyList<StockVideoItem>>> HandleAsync(
        SearchStockVideosQuery query,
        CancellationToken cancellationToken = default)
    {
        var items = await provider.SearchAsync(query.Search, query.Category, cancellationToken);
        return Result.Success(items);
    }
}
