using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Catalog.Presentation.Controllers;

[ApiController]
[Authorize]
[Route(BaseRoute)]
public sealed class ProductVariantsController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}/products/{productId:guid}/variants";
    private const string VariantByIdRoute = "{variantId:guid}";

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ProductVariantResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetVariants(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid productId,
        CancellationToken cancellationToken)
    {
        var query = new GetProductVariantsQuery(tenantId, productId);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost]
    [ProducesResponseType(typeof(ProductVariantResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateVariant(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid productId,
        [FromBody] CreateProductVariantRequest request,
        CancellationToken cancellationToken)
    {
        var command = new CreateProductVariantCommand(
            tenantId,
            productId,
            request.Sku,
            request.Name,
            request.Options,
            request.Price,
            request.CompareAtPrice,
            request.StockQuantity,
            request.IsActive,
            request.SortOrder,
            request.SwatchHex,
            request.ImageUrl,
            request.CostPrice);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(
            result,
            response => CreatedAtAction(nameof(GetVariants), new { tenantId, productId }, response));
    }

    [HttpPut(VariantByIdRoute)]
    [ProducesResponseType(typeof(ProductVariantResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateVariant(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid productId,
        [FromRoute] Guid variantId,
        [FromBody] UpdateProductVariantRequest request,
        CancellationToken cancellationToken)
    {
        var command = new UpdateProductVariantCommand(
            tenantId,
            productId,
            variantId,
            request.Sku,
            request.Name,
            request.Options,
            request.Price,
            request.CompareAtPrice,
            request.StockQuantity,
            request.IsActive,
            request.SortOrder,
            request.SwatchHex,
            request.ImageUrl,
            request.CostPrice);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpDelete(VariantByIdRoute)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteVariant(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid productId,
        [FromRoute] Guid variantId,
        CancellationToken cancellationToken)
    {
        var command = new DeleteProductVariantCommand(tenantId, productId, variantId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, NoContent);
    }
}
