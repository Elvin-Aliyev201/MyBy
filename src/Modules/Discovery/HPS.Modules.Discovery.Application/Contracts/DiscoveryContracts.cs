using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Discovery.Application.Contracts;

public sealed record GetDiscoveryLayoutQuery(
    string StoreSlug,
    string? CategorySlug = null) : IQuery<DiscoveryLayoutResponse>;

public sealed record DiscoveryFilterInput(
    string FilterId,
    IReadOnlyList<string>? Values = null,
    decimal? Min = null,
    decimal? Max = null,
    bool? BoolValue = null);

public sealed record ExecuteDiscoverySearchQuery(
    string StoreSlug,
    string? CategorySlug = null,
    string? SearchId = null,
    string? SearchTerm = null,
    IReadOnlyList<DiscoveryFilterInput>? Filters = null,
    string? SortBy = null,
    int Page = 1,
    int PageSize = 20) : IQuery<DiscoverySearchResponse>;

public sealed record DiscoveryFacetOptionResponse(
    string Value,
    string Label,
    int Count,
    IReadOnlyDictionary<string, string>? Meta = null);

public sealed record DiscoveryFilterWidgetResponse(
    string Id,
    string DisplayName,
    IReadOnlyList<string> TargetAttributes,
    string FilterType,
    string PlacementSlot,
    int SortOrder,
    bool CollapsedByDefault,
    string? Unit,
    decimal? RangeMin,
    decimal? RangeMax,
    decimal? RangeStep,
    IReadOnlyList<DiscoveryFacetOptionResponse> Options);

public sealed record DiscoverySearchWidgetResponse(
    string Id,
    string DisplayName,
    string Placeholder,
    string PlacementSlot,
    string MatchStrategy,
    int MinChars,
    int SortOrder);

public sealed record DiscoverySlotResponse(
    string SlotKey,
    string DisplayName,
    string LayoutOrientation,
    string ResponsiveBehavior,
    int MaxWidgets,
    IReadOnlyList<DiscoverySearchWidgetResponse> SearchWidgets,
    IReadOnlyList<DiscoveryFilterWidgetResponse> FilterWidgets);

public sealed record DiscoveryLayoutResponse(
    Guid TenantId,
    string StoreSlug,
    string StoreName,
    int ConfigVersionNumber,
    string? CategorySlug,
    IReadOnlyList<DiscoverySlotResponse> Slots);

public sealed record DiscoveryAppliedFilterResponse(
    string FilterId,
    string DisplayName,
    IReadOnlyList<string>? Values,
    decimal? Min,
    decimal? Max,
    bool? BoolValue);

public sealed record DiscoveryProductResponse(
    Guid Id,
    Guid CategoryId,
    string CategorySlug,
    string Sku,
    string Title,
    string Slug,
    string? Description,
    decimal Price,
    decimal? CompareAtPrice,
    string Currency,
    int StockQuantity,
    IReadOnlyList<string> ImageUrls,
    IReadOnlyList<DiscoveryProductAttributeSnapshot> Attributes,
    DateTime CreatedAtUtc);

public sealed record DiscoverySearchResponse(
    Guid TenantId,
    string StoreSlug,
    string? CategorySlug,
    string? SearchTerm,
    string SortBy,
    int Page,
    int PageSize,
    int TotalCount,
    int TotalPages,
    IReadOnlyList<DiscoveryAppliedFilterResponse> AppliedFilters,
    IReadOnlyList<DiscoveryFilterWidgetResponse> Facets,
    IReadOnlyList<DiscoveryProductResponse> Products);

public sealed record DiscoverySuggestProductResponse(
    Guid Id,
    string Title,
    string Slug,
    string Sku,
    decimal Price,
    decimal? CompareAtPrice,
    string Currency,
    string? ThumbnailUrl,
    string CategorySlug,
    int StockQuantity);

public sealed record DiscoverySuggestCategoryResponse(
    Guid Id,
    string Name,
    string Slug);

public sealed record DiscoverySuggestBrandResponse(
    Guid Id,
    string Name,
    string Slug,
    string? LogoUrl);

public sealed record DiscoverySuggestResponse(
    IReadOnlyList<DiscoverySuggestProductResponse> Products,
    IReadOnlyList<DiscoverySuggestCategoryResponse> Categories,
    IReadOnlyList<DiscoverySuggestBrandResponse> Brands);

public sealed record ExecuteDiscoverySuggestQuery(
    string StoreSlug,
    string Term,
    int Limit = 6) : IQuery<DiscoverySuggestResponse>;
