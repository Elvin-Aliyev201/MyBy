using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Presentation.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Catalog.Presentation.Controllers;

[ApiController]
[AllowAnonymous]
[Route(BaseRoute)]
public sealed class StorefrontCatalogController(ISender sender) : CatalogApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/storefront/{slug}";
    private const string CategoriesRoute = "categories";
    private const string ProductsRoute = "products";
    private const string ProductBySlugRoute = "products/{productSlug}";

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
}
