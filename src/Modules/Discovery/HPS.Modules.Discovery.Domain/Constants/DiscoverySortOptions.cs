namespace HPS.Modules.Discovery.Domain.Constants;

public static class DiscoverySortOptions
{
    public const string Newest = "newest";
    public const string PriceAsc = "price_asc";
    public const string PriceDesc = "price_desc";
    public const string TitleAsc = "title_asc";

    public static readonly IReadOnlySet<string> All = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        Newest,
        PriceAsc,
        PriceDesc,
        TitleAsc
    };

    public static bool IsValid(string sortBy) => All.Contains(sortBy);
}
