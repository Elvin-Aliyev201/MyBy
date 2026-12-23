using System.Security.Cryptography;
using System.Text;

namespace HPS.BuildingBlocks.Application.Caching;

public static class CacheKeys
{
    public static string StoreConfigBySlug(string normalizedSlug) =>
        $"storefront:config:{normalizedSlug}";

    public static string CatalogNamespace(Guid tenantId) =>
        $"ns:catalog:{tenantId:N}";

    public static string DiscoveryLayout(Guid tenantId, int configVersion, long catalogVersion, string? categorySlug) =>
        $"discovery:layout:{tenantId:N}:c{configVersion}:v{catalogVersion}:{(string.IsNullOrWhiteSpace(categorySlug) ? "all" : categorySlug.Trim().ToLowerInvariant())}";

    public static string DiscoverySearch(Guid tenantId, int configVersion, long catalogVersion, string queryHash) =>
        $"discovery:search:{tenantId:N}:c{configVersion}:v{catalogVersion}:{queryHash}";

    public static string DiscoverySuggest(Guid tenantId, int configVersion, long catalogVersion, string normalizedTerm, int limit) =>
        $"discovery:suggest:{tenantId:N}:c{configVersion}:v{catalogVersion}:{limit}:{normalizedTerm}";

    public static string StorefrontCategories(Guid tenantId, long catalogVersion) =>
        $"storefront:categories:{tenantId:N}:v{catalogVersion}";

    public static string StorefrontBrands(Guid tenantId, long catalogVersion) =>
        $"storefront:brands:{tenantId:N}:v{catalogVersion}";

    public static string StorefrontProductBySlug(Guid tenantId, long catalogVersion, string normalizedProductSlug) =>
        $"storefront:product:{tenantId:N}:v{catalogVersion}:{normalizedProductSlug}";

    public static string AnalyticsOverview(Guid tenantId, string rangeKey) =>
        $"analytics:overview:{tenantId:N}:{rangeKey}";

    public static string ComputeShortHash(string input) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(input)))[..16];
}
