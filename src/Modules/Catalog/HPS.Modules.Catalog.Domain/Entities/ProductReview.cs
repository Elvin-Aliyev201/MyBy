using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Catalog.Domain.Entities;

public sealed class ProductReview : AggregateRoot, IAuditableEntity
{
    private const int MinRating = 1;
    private const int MaxRating = 5;

    private ProductReview()
    {
    }

    private ProductReview(
        Guid id,
        Guid tenantId,
        Guid productId,
        string authorName,
        int rating,
        string title,
        string comment,
        bool isApproved)
        : base(id)
    {
        TenantId = tenantId;
        ProductId = productId;
        AuthorName = authorName.Trim();
        Rating = rating;
        Title = string.IsNullOrWhiteSpace(title) ? string.Empty : title.Trim();
        Comment = comment.Trim();
        IsApproved = isApproved;
    }

    public Guid TenantId { get; private set; }
    public Guid ProductId { get; private set; }
    public string AuthorName { get; private set; } = string.Empty;
    public int Rating { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public string Comment { get; private set; } = string.Empty;
    public bool IsApproved { get; private set; } = true;
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static ProductReview Create(
        Guid tenantId,
        Guid productId,
        string authorName,
        int rating,
        string? title,
        string comment,
        bool isApproved = true)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        if (productId == Guid.Empty)
        {
            throw new ArgumentException("Product id cannot be empty.", nameof(productId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(authorName);
        ArgumentException.ThrowIfNullOrWhiteSpace(comment);

        if (rating is < MinRating or > MaxRating)
        {
            throw new ArgumentOutOfRangeException(nameof(rating));
        }

        return new ProductReview(
            Guid.NewGuid(),
            tenantId,
            productId,
            authorName,
            rating,
            title ?? string.Empty,
            comment,
            isApproved);
    }

    public void SetApproval(bool isApproved)
    {
        IsApproved = isApproved;
    }
}
