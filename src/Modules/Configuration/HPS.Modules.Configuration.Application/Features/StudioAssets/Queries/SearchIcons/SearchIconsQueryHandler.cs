using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.StudioAssets.Queries.SearchIcons;

public sealed class SearchIconsQueryHandler(IIconCatalogProvider iconCatalogProvider)
    : IQueryHandler<SearchIconsQuery, IReadOnlyList<IconCatalogItem>>
{
    private const int DefaultLimit = 36;
    private const int MinLimit = 1;
    private const int MaxLimit = 60;

    public async Task<Result<IReadOnlyList<IconCatalogItem>>> HandleAsync(
        SearchIconsQuery query,
        CancellationToken cancellationToken)
    {
        var limit = Math.Clamp(query.Limit ?? DefaultLimit, MinLimit, MaxLimit);
        var result = await iconCatalogProvider.SearchAsync(
            query.Search,
            query.Prefix,
            limit,
            cancellationToken);

        return Result.Success(result);
    }
}
