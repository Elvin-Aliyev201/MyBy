using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Catalog.Domain.Entities;

public sealed class ProductVariant : AggregateRoot, IAuditableEntity
{
    private ProductVariant()
    {
    }

    private ProductVariant(
        Guid id,
        Guid tenantId,
        Guid productId,
        string sku,
        string name,
        string optionsJson,
        decimal price,
        decimal? compareAtPrice,
        int stockQuantity,
        bool isActive,
        int sortOrder,
        string? swatchHex,
        string? imageUrl,
        decimal? costPrice)
        : base(id)
    {
        TenantId = tenantId;
        ProductId = productId;
        Sku = sku.Trim();
        NormalizedSku = sku.Trim().ToUpperInvariant();
        Name = name.Trim();
        OptionsJson = string.IsNullOrWhiteSpace(optionsJson) ? "{}" : optionsJson;
        Price = price;
        CompareAtPrice = compareAtPrice;
        StockQuantity = stockQuantity;
        IsActive = isActive;
        SortOrder = sortOrder;
        SwatchHex = NormalizeOptionalString(swatchHex);
        ImageUrl = NormalizeOptionalString(imageUrl);
        CostPrice = costPrice;
    }

    public Guid TenantId { get; private set; }
    public Guid ProductId { get; private set; }
    public string Sku { get; private set; } = string.Empty;
    public string NormalizedSku { get; private set; } = string.Empty;
    public string Name { get; private set; } = string.Empty;
    public string OptionsJson { get; private set; } = "{}";
    public decimal Price { get; private set; }
    public decimal? CompareAtPrice { get; private set; }
    public int StockQuantity { get; private set; }
    public bool IsActive { get; private set; }
    public int SortOrder { get; private set; }
    public string? SwatchHex { get; private set; }
    public string? ImageUrl { get; private set; }
    public decimal? CostPrice { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static ProductVariant Create(
        Guid tenantId,
        Guid productId,
        string sku,
        string name,
        string? optionsJson,
        decimal price,
        decimal? compareAtPrice,
        int stockQuantity,
        bool isActive = true,
        int sortOrder = 0,
        string? swatchHex = null,
        string? imageUrl = null,
        decimal? costPrice = null)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        if (productId == Guid.Empty)
        {
            throw new ArgumentException("Product id cannot be empty.", nameof(productId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(sku);
        ArgumentException.ThrowIfNullOrWhiteSpace(name);

        if (price < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(price));
        }

        if (compareAtPrice is < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(compareAtPrice));
        }

        if (stockQuantity < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(stockQuantity));
        }

        if (costPrice is < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(costPrice));
        }

        return new ProductVariant(
            Guid.NewGuid(),
            tenantId,
            productId,
            sku,
            name,
            string.IsNullOrWhiteSpace(optionsJson) ? "{}" : optionsJson,
            price,
            compareAtPrice,
            stockQuantity,
            isActive,
            sortOrder,
            swatchHex,
            imageUrl,
            costPrice);
    }

    public void Update(
        string sku,
        string name,
        string? optionsJson,
        decimal price,
        decimal? compareAtPrice,
        int stockQuantity,
        bool isActive,
        int sortOrder,
        string? swatchHex = null,
        string? imageUrl = null,
        decimal? costPrice = null)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(sku);
        ArgumentException.ThrowIfNullOrWhiteSpace(name);

        if (price < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(price));
        }

        if (compareAtPrice is < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(compareAtPrice));
        }

        if (stockQuantity < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(stockQuantity));
        }

        if (costPrice is < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(costPrice));
        }

        Sku = sku.Trim();
        NormalizedSku = sku.Trim().ToUpperInvariant();
        Name = name.Trim();
        OptionsJson = string.IsNullOrWhiteSpace(optionsJson) ? "{}" : optionsJson;
        Price = price;
        CompareAtPrice = compareAtPrice;
        StockQuantity = stockQuantity;
        IsActive = isActive;
        SortOrder = sortOrder;
        SwatchHex = NormalizeOptionalString(swatchHex);
        ImageUrl = NormalizeOptionalString(imageUrl);
        CostPrice = costPrice;
    }

    private static string? NormalizeOptionalString(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }
}
