using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Discovery.Domain.Errors;

public static class DiscoveryErrors
{
    public static readonly Error StoreNotFound = Error.NotFound(
        "Discovery.StoreNotFound",
        "The requested store was not found.");

    public static readonly Error StoreConfigNotPublished = Error.NotFound(
        "Discovery.StoreConfigNotPublished",
        "The store does not have an active published configuration.");

    public static readonly Error FiltersModuleDisabled = Error.Validation(
        "Discovery.FiltersModuleDisabled",
        "The filters module is disabled for this store.");

    public static readonly Error SearchModuleDisabled = Error.Validation(
        "Discovery.SearchModuleDisabled",
        "The search module is disabled for this store.");

    public static readonly Error ProductsModuleDisabled = Error.Validation(
        "Discovery.ProductsModuleDisabled",
        "The products module is disabled for this store.");

    public static Error UnknownOrDisabledFilter(string filterId) =>
        Error.Validation(
            "Discovery.UnknownOrDisabledFilter",
            $"Filter '{filterId}' does not exist or is disabled in the active store configuration.");

    public static Error UnknownOrDisabledSearch(string searchId) =>
        Error.Validation(
            "Discovery.UnknownOrDisabledSearch",
            $"Search widget '{searchId}' does not exist or is disabled in the active store configuration.");

    public static Error SearchTermTooShort(string searchId, int minChars) =>
        Error.Validation(
            "Discovery.SearchTermTooShort",
            $"Search widget '{searchId}' requires at least {minChars} characters.");

    public static Error InvalidFilterValue(string filterId, string reason) =>
        Error.Validation(
            "Discovery.InvalidFilterValue",
            $"Filter '{filterId}' received an invalid value: {reason}");

    public static Error InvalidSortOption(string sortBy) =>
        Error.Validation(
            "Discovery.InvalidSortOption",
            $"Sort option '{sortBy}' is not supported.");
}
