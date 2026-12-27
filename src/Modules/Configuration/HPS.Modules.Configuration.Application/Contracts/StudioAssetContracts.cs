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

public sealed record IconCatalogItem(
    string Id,
    string Prefix,
    string Name,
    string PreviewUrl);

public sealed record SearchIconsQuery(
    string? Search,
    string? Prefix,
    int? Limit) : IQuery<IReadOnlyList<IconCatalogItem>>;

public sealed record StockPhotoItem(
    string Id,
    string Url,
    string ThumbUrl,
    string Alt,
    string Photographer,
    string Source,
    string Category);

public sealed record SearchStockPhotosQuery(
    string? Search,
    string? Category,
    int? Page) : IQuery<IReadOnlyList<StockPhotoItem>>;

public sealed record LottieCatalogItem(
    string Id,
    string Name,
    string Category,
    string Url,
    string PreviewEmoji);

public sealed record SearchLottieAnimationsQuery(
    string? Search,
    string? Category) : IQuery<IReadOnlyList<LottieCatalogItem>>;

public sealed record StockVideoItem(
    string Id,
    string VideoUrl,
    string PreviewImageUrl,
    string Title,
    string Category,
    int DurationSeconds,
    string Source);

public sealed record SearchStockVideosQuery(
    string? Search,
    string? Category) : IQuery<IReadOnlyList<StockVideoItem>>;

public sealed record DividerCatalogItem(
    string Id,
    string Name,
    string Category,
    string ViewBox,
    string PathData,
    string? SecondaryPathData,
    bool IsStrokeOnly,
    int DefaultHeightPx,
    int DefaultStrokeWidth,
    string? StrokeDashArray);

public sealed record SearchDividersQuery(
    string? Search,
    string? Category) : IQuery<IReadOnlyList<DividerCatalogItem>>;
