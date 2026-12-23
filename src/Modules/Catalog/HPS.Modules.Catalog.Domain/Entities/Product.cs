using HPS.BuildingBlocks.Domain.Primitives;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Domain.Entities;

public sealed class Product : AggregateRoot, IAuditableEntity
{
    private readonly List<ProductAttributeValue> _attributeValues = [];

    private Product()
    {
    }

    private Product(
        Guid id,
        Guid tenantId,
        Guid categoryId,
        string sku,
        string title,
        string slug,
        string? description,
        decimal price,
        string currency,
        int stockQuantity,
        ProductStatus status,
        string? imageUrlsJson,
        decimal? compareAtPrice = null)
        : base(id)
    {
        TenantId = tenantId;
        CategoryId = categoryId;
        Sku = sku.Trim();
        NormalizedSku = sku.Trim().ToUpperInvariant();
        Title = title.Trim();
        Slug = slug.Trim().ToLowerInvariant();
        NormalizedSlug = slug.Trim().ToUpperInvariant();
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        Price = price;
        CompareAtPrice = compareAtPrice;
        Currency = currency.Trim().ToUpperInvariant();
        StockQuantity = stockQuantity;
        Status = status;
        ImageUrlsJson = imageUrlsJson;
    }

    public Guid TenantId { get; private set; }
    public Guid CategoryId { get; private set; }
    public string Sku { get; private set; } = string.Empty;
    public string NormalizedSku { get; private set; } = string.Empty;
    public string Title { get; private set; } = string.Empty;
    public string Slug { get; private set; } = string.Empty;
    public string NormalizedSlug { get; private set; } = string.Empty;
    public string? Description { get; private set; }
    public decimal Price { get; private set; }
    public decimal? CompareAtPrice { get; private set; }
    public string Currency { get; private set; } = string.Empty;
    public int StockQuantity { get; private set; }
    public ProductStatus Status { get; private set; }
    public string? ImageUrlsJson { get; private set; }
    public byte[] RowVersion { get; private set; } = [];
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public IReadOnlyCollection<ProductAttributeValue> AttributeValues => _attributeValues.AsReadOnly();

    public static Product Create(
        Guid tenantId,
        Guid categoryId,
        string sku,
        string title,
        string slug,
        string? description,
        decimal price,
        string currency,
        int stockQuantity,
        string? imageUrlsJson,
        ProductStatus status = ProductStatus.Draft,
        decimal? compareAtPrice = null)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        if (categoryId == Guid.Empty)
        {
            throw new ArgumentException("Category id cannot be empty.", nameof(categoryId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(sku);
        ArgumentException.ThrowIfNullOrWhiteSpace(title);
        ArgumentException.ThrowIfNullOrWhiteSpace(slug);
        ArgumentException.ThrowIfNullOrWhiteSpace(currency);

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

        return new Product(
            Guid.NewGuid(),
            tenantId,
            categoryId,
            sku,
            title,
            slug,
            description,
            price,
            currency,
            stockQuantity,
            status,
            imageUrlsJson,
            compareAtPrice);
    }

    public void UpdateDetails(
        Guid categoryId,
        string sku,
        string title,
        string slug,
        string? description,
        decimal price,
        string currency,
        int stockQuantity,
        string? imageUrlsJson,
        decimal? compareAtPrice = null)
    {
        if (categoryId == Guid.Empty)
        {
            throw new ArgumentException("Category id cannot be empty.", nameof(categoryId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(sku);
        ArgumentException.ThrowIfNullOrWhiteSpace(title);
        ArgumentException.ThrowIfNullOrWhiteSpace(slug);
        ArgumentException.ThrowIfNullOrWhiteSpace(currency);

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

        CategoryId = categoryId;
        Sku = sku.Trim();
        NormalizedSku = sku.Trim().ToUpperInvariant();
        Title = title.Trim();
        Slug = slug.Trim().ToLowerInvariant();
        NormalizedSlug = slug.Trim().ToUpperInvariant();
        Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        Price = price;
        CompareAtPrice = compareAtPrice;
        Currency = currency.Trim().ToUpperInvariant();
        StockQuantity = stockQuantity;
        ImageUrlsJson = imageUrlsJson;
    }

    public void SetStatus(ProductStatus status)
    {
        Status = status;
    }

    public void SetCategory(Guid categoryId)
    {
        if (categoryId == Guid.Empty)
        {
            throw new ArgumentException("Category id cannot be empty.", nameof(categoryId));
        }

        CategoryId = categoryId;
    }

    public void SetPrice(decimal price)
    {
        if (price < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(price));
        }

        Price = price;
    }

    public void SetStockQuantity(int stockQuantity)
    {
        if (stockQuantity < 0)
        {
            throw new ArgumentOutOfRangeException(nameof(stockQuantity));
        }

        StockQuantity = stockQuantity;
    }

    public Result DeductStock(int quantity)
    {
        if (quantity <= 0 || StockQuantity < quantity)
        {
            return Error.Validation(
                "Catalog.InsufficientStock",
                $"Insufficient stock for product '{Sku}'. Requested: {quantity}, Available: {StockQuantity}.");
        }

        StockQuantity -= quantity;
        return Result.Success();
    }

    public void RestoreStock(int quantity)
    {
        if (quantity <= 0)
        {
            throw new ArgumentOutOfRangeException(nameof(quantity));
        }

        StockQuantity += quantity;
    }

    public void SetAttributeValues(IEnumerable<ProductAttributeValue> values)
    {
        ArgumentNullException.ThrowIfNull(values);

        var incomingByDefinitionId = values.ToDictionary(v => v.AttributeDefinitionId);

        for (var i = _attributeValues.Count - 1; i >= 0; i--)
        {
            if (!incomingByDefinitionId.ContainsKey(_attributeValues[i].AttributeDefinitionId))
            {
                _attributeValues.RemoveAt(i);
            }
        }

        var existingByDefinitionId = _attributeValues.ToDictionary(v => v.AttributeDefinitionId);
        foreach (var incoming in incomingByDefinitionId.Values)
        {
            if (existingByDefinitionId.TryGetValue(incoming.AttributeDefinitionId, out var existing))
            {
                existing.UpdateFrom(incoming);
            }
            else
            {
                _attributeValues.Add(incoming);
            }
        }
    }
}
