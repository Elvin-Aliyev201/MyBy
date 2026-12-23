using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.StudioAssets.Queries.GetFontCatalog;

public sealed class GetFontCatalogQueryHandler(IFontCatalogProvider fontCatalogProvider)
    : IQueryHandler<GetFontCatalogQuery, IReadOnlyList<FontCatalogItem>>
{
    public async Task<Result<IReadOnlyList<FontCatalogItem>>> HandleAsync(
        GetFontCatalogQuery query,
        CancellationToken cancellationToken)
    {
        var fonts = await fontCatalogProvider.GetFontsAsync(cancellationToken);
        IEnumerable<FontCatalogItem> filtered = fonts;

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            filtered = filtered.Where(font =>
                font.Family.Contains(term, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(query.Category))
        {
            var category = query.Category.Trim();
            filtered = filtered.Where(font =>
                string.Equals(font.Category, category, StringComparison.OrdinalIgnoreCase));
        }

        if (query.AzerbaijaniOnly == true)
        {
            filtered = filtered.Where(font => font.SupportsAzerbaijani);
        }

        if (query.CyrillicOnly == true)
        {
            filtered = filtered.Where(font => font.SupportsCyrillic);
        }

        IReadOnlyList<FontCatalogItem> result = filtered.ToList();
        return Result.Success(result);
    }
}
