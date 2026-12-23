namespace HPS.Modules.Catalog.Application.Features.Products.Common;

internal static class ProductBulkActions
{
    public const string SetStatus = "SetStatus";
    public const string AdjustPricePercent = "AdjustPricePercent";
    public const string SetCategory = "SetCategory";
    public const string SetStock = "SetStock";
    public const string AdjustStockDelta = "AdjustStockDelta";

    public const int MaxBulkProductIds = 200;
    public const decimal MinPricePercentAdjustment = -90m;
    public const decimal MaxPricePercentAdjustment = 500m;
    public const decimal MinClampedPrice = 0.01m;

    private static readonly HashSet<string> Supported = new(StringComparer.OrdinalIgnoreCase)
    {
        SetStatus,
        AdjustPricePercent,
        SetCategory,
        SetStock,
        AdjustStockDelta
    };

    public static bool IsSupported(string? action) =>
        !string.IsNullOrWhiteSpace(action) && Supported.Contains(action.Trim());
}
