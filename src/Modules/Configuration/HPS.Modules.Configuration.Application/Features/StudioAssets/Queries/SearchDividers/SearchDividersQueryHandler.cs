using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.StudioAssets.Queries.SearchDividers;

public sealed class SearchDividersQueryHandler(IDividerCatalogProvider dividerCatalogProvider)
    : IQueryHandler<SearchDividersQuery, IReadOnlyList<DividerCatalogItem>>
{
    public async Task<Result<IReadOnlyList<DividerCatalogItem>>> HandleAsync(
        SearchDividersQuery query,
        CancellationToken cancellationToken)
    {
        var result = await dividerCatalogProvider.SearchAsync(
            query.Search,
            query.Category,
            cancellationToken);

        return Result.Success(result);
    }
}
