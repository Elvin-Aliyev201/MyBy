using HPS.Modules.Discovery.Application.Contracts;

namespace HPS.Modules.Discovery.Presentation.Requests;

public sealed record DiscoverySearchRequest(
    string? CategorySlug = null,
    string? SearchId = null,
    string? SearchTerm = null,
    IReadOnlyList<DiscoveryFilterInput>? Filters = null,
    string? SortBy = null,
    int Page = 1,
    int PageSize = 20);
