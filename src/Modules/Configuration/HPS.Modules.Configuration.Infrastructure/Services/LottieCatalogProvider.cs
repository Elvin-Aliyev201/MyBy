using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Infrastructure.Services;

internal sealed class LottieCatalogProvider : ILottieCatalogProvider
{
    private static readonly IReadOnlyList<LottieCatalogItem> CuratedAnimations =
    [
        new("hero-sparkles", "Floating Sparkles", "hero", "https://assets2.lottiefiles.com/packages/lf20_obhph3sh.json", "✨"),
        new("hero-abstract-wave", "Abstract Gradient Wave", "hero", "https://assets9.lottiefiles.com/packages/lf20_qmfs6c3i.json", "🌊"),
        new("hero-shopping-bag", "Modern Shopping Bag", "hero", "https://assets4.lottiefiles.com/packages/lf20_5ngs2ksb.json", "🛍️"),
        new("promo-flash-sale", "Flash Sale Pulse", "promo", "https://assets10.lottiefiles.com/packages/lf20_2glqweqs.json", "⚡"),
        new("promo-gift-box", "Gift Box Reveal", "promo", "https://assets5.lottiefiles.com/packages/lf20_jbrw3hcz.json", "🎁"),
        new("promo-confetti", "Celebration Confetti", "promo", "https://assets1.lottiefiles.com/packages/lf20_rovf9gzu.json", "🎉"),
        new("shipping-fast-truck", "Express Delivery Truck", "shipping", "https://assets3.lottiefiles.com/packages/lf20_6sxyjyjj.json", "🚚"),
        new("shipping-package-box", "Parcel Packing Box", "shipping", "https://assets7.lottiefiles.com/packages/lf20_jcikwtux.json", "📦"),
        new("shipping-world-map", "Global Shipping Route", "shipping", "https://assets8.lottiefiles.com/packages/lf20_bhebjzpu.json", "🌍"),
        new("trust-verified-badge", "Verified Trust Badge", "trust", "https://assets6.lottiefiles.com/packages/lf20_s2lryxtd.json", "🛡️"),
        new("trust-five-stars", "Five Star Rating", "trust", "https://assets2.lottiefiles.com/packages/lf20_kyu7xb1v.json", "⭐"),
        new("trust-secure-payment", "Secure Card Payment", "trust", "https://assets9.lottiefiles.com/packages/lf20_yzoqyyqf.json", "🔒"),
        new("empty-cart", "Empty Shopping Cart", "empty", "https://assets10.lottiefiles.com/packages/lf20_qh5z2fdq.json", "🛒"),
        new("empty-search", "No Search Results", "empty", "https://assets4.lottiefiles.com/packages/lf20_tmsiddoc.json", "🔍"),
        new("success-check", "Order Confirmed Check", "success", "https://assets1.lottiefiles.com/packages/lf20_jbrw3hcz.json", "✅"),
        new("success-trophy", "Milestone Celebration", "success", "https://assets2.lottiefiles.com/packages/lf20_touohxv0.json", "🏆")
    ];

    public Task<IReadOnlyList<LottieCatalogItem>> SearchAsync(
        string? search,
        string? category,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        IEnumerable<LottieCatalogItem> filtered = CuratedAnimations;

        if (!string.IsNullOrWhiteSpace(category) && !string.Equals(category, "all", StringComparison.OrdinalIgnoreCase))
        {
            var normalizedCategory = category.Trim();
            filtered = filtered.Where(item =>
                string.Equals(item.Category, normalizedCategory, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            filtered = filtered.Where(item =>
                item.Name.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                item.Category.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                item.Id.Contains(term, StringComparison.OrdinalIgnoreCase));
        }

        IReadOnlyList<LottieCatalogItem> result = filtered.ToList();
        return Task.FromResult(result);
    }
}
