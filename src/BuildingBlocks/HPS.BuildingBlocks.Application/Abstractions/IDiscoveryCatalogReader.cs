namespace HPS.BuildingBlocks.Application.Abstractions;

public sealed record DiscoveryFilterCriterion(
    string FilterId,
    string AttributeKey,
    string DataType,
    IReadOnlyList<string>? Values,
    decimal? Min,
    decimal? Max,
    bool? BoolValue);

public sealed record DiscoverySearchCriterion(
    string Term,
    string MatchStrategy,
    IReadOnlyList<string> BuiltInFields,
    IReadOnlyList<string> TargetAttributeKeys);

public sealed record DiscoveryFacetRequest(
    string FilterId,
    string AttributeKey,
    string DataType);

public sealed record DiscoveryCatalogQuery(
    Guid TenantId,
    string? CategorySlug,
    DiscoverySearchCriterion? Search,
    IReadOnlyList<DiscoveryFilterCriterion> Filters,
    IReadOnlyList<DiscoveryFacetRequest> FacetRequests,
    string SortBy,
    int Page,
    int PageSize);

public sealed record DiscoveryProductAttributeSnapshot(
    Guid AttributeDefinitionId,
    string Key,
    string DisplayName,
    string DataType,
    string? Unit,
    string? ValueText,
    decimal? ValueNumber,
    bool? ValueBoolean,
    IReadOnlyList<string>? ValueArray);

public sealed record DiscoveryProductSnapshot(
    Guid Id,
    Guid CategoryId,
    string CategorySlug,
    string Sku,
    string Title,
    string Slug,
    string? Description,
    decimal Price,
    string Currency,
    int StockQuantity,
    IReadOnlyList<string> ImageUrls,
    IReadOnlyList<DiscoveryProductAttributeSnapshot> Attributes,
    DateTime CreatedAtUtc,
    decimal? CompareAtPrice = null);

public sealed record DiscoveryFacetOptionSnapshot(string Value, int Count);

public sealed record DiscoveryFacetSnapshot(
    string FilterId,
    string AttributeKey,
    IReadOnlyList<DiscoveryFacetOptionSnapshot> Options,
    decimal? MinValue,
    decimal? MaxValue);

public sealed record DiscoveryCatalogResult(
    IReadOnlyList<DiscoveryProductSnapshot> Items,
    int TotalCount,
    IReadOnlyList<DiscoveryFacetSnapshot> Facets);

public interface IDiscoveryCatalogReader
{
    Task<DiscoveryCatalogResult> SearchAsync(
        DiscoveryCatalogQuery query,
        CancellationToken cancellationToken = default);
}
