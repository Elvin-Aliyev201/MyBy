using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Catalog.Application.Contracts;

public sealed record ProductReviewDto(
    Guid Id,
    Guid ProductId,
    string ProductTitle,
    string AuthorName,
    int Rating,
    string Title,
    string Comment,
    bool IsApproved,
    DateTime CreatedAtUtc);

public sealed record ProductReviewsSummaryDto(
    double AverageRating,
    int TotalCount,
    IReadOnlyList<ProductReviewDto> Reviews);

public sealed record GetStorefrontProductReviewsQuery(
    string StoreSlug,
    string ProductSlug) : IQuery<ProductReviewsSummaryDto>;

public sealed record SubmitStorefrontProductReviewCommand(
    string StoreSlug,
    string ProductSlug,
    string AuthorName,
    int Rating,
    string? Title,
    string Comment) : ICommand<ProductReviewDto>;

public sealed record GetTenantReviewsQuery(
    Guid TenantId) : IQuery<IReadOnlyList<ProductReviewDto>>;

public sealed record SetProductReviewApprovalCommand(
    Guid TenantId,
    Guid ReviewId,
    bool IsApproved) : ICommand<ProductReviewDto>;

public sealed record DeleteProductReviewCommand(
    Guid TenantId,
    Guid ReviewId) : ICommand;
