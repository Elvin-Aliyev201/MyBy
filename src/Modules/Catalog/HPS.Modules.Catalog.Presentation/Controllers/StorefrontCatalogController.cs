using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HPS.Modules.Catalog.Presentation.Controllers;

[ApiController]
[AllowAnonymous]
[Route(BaseRoute)]
public sealed class StorefrontCatalogController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/storefront/{slug}";
    private const string CategoriesRoute = "categories";
    private const string BrandsRoute = "brands";
    private const string ProductsRoute = "products";
    private const string ProductBySlugRoute = "products/{productSlug}";
    private const string ProductVariantsRoute = "products/{productSlug}/variants";
    private const string ProductReviewsRoute = "products/{productSlug}/reviews";
    private const string SensitiveRateLimitPolicy = "sensitive";

    [HttpGet(CategoriesRoute)]
    [ProducesResponseType(typeof(IReadOnlyList<CategoryResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetCategories(
        [FromRoute] string slug,
        CancellationToken cancellationToken)
    {
        var query = new GetStorefrontCategoriesQuery(slug);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(BrandsRoute)]
    [ProducesResponseType(typeof(IReadOnlyList<BrandResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetBrands(
        [FromRoute] string slug,
        CancellationToken cancellationToken)
    {
        var query = new GetStorefrontBrandsQuery(slug);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(ProductsRoute)]
    [ProducesResponseType(typeof(PagedResponse<ProductResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProducts(
        [FromRoute] string slug,
        [FromQuery] string? categorySlug,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var query = new GetStorefrontProductsQuery(slug, categorySlug, search, page, pageSize);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(ProductBySlugRoute)]
    [ProducesResponseType(typeof(ProductResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProductBySlug(
        [FromRoute] string slug,
        [FromRoute] string productSlug,
        CancellationToken cancellationToken)
    {
        var query = new GetStorefrontProductBySlugQuery(slug, productSlug);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(ProductVariantsRoute)]
    [ProducesResponseType(typeof(IReadOnlyList<ProductVariantResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProductVariants(
        [FromRoute] string slug,
        [FromRoute] string productSlug,
        CancellationToken cancellationToken)
    {
        var query = new GetStorefrontProductVariantsQuery(slug, productSlug);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(ProductReviewsRoute)]
    [ProducesResponseType(typeof(ProductReviewsSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProductReviews(
        [FromRoute] string slug,
        [FromRoute] string productSlug,
        CancellationToken cancellationToken)
    {
        var query = new GetStorefrontProductReviewsQuery(slug, productSlug);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost(ProductReviewsRoute)]
    [EnableRateLimiting(SensitiveRateLimitPolicy)]
    [ProducesResponseType(typeof(ProductReviewDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SubmitProductReview(
        [FromRoute] string slug,
        [FromRoute] string productSlug,
        [FromBody] SubmitProductReviewRequest request,
        CancellationToken cancellationToken)
    {
        var command = new SubmitStorefrontProductReviewCommand(
            slug,
            productSlug,
            request.AuthorName,
            request.Rating,
            request.Title,
            request.Comment);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(
            result,
            response => CreatedAtAction(nameof(GetProductReviews), new { slug, productSlug }, response));
    }
}
