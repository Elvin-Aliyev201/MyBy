using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record FontCatalogItem(
    string Family,
    string Category,
    IReadOnlyList<int> Weights,
    IReadOnlyList<string> Subsets,
    bool SupportsAzerbaijani,
    bool SupportsCyrillic);

public sealed record GetFontCatalogQuery(
    string? Search,
    string? Category,
    bool? AzerbaijaniOnly,
    bool? CyrillicOnly) : IQuery<IReadOnlyList<FontCatalogItem>>;
