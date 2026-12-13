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
public sealed class ProductReviewsController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}/reviews";
    private const string ReviewByIdRoute = "{reviewId:guid}";
    private const string ReviewApprovalRoute = "{reviewId:guid}/approval";

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ProductReviewDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTenantReviews(
        [FromRoute] Guid tenantId,
        CancellationToken cancellationToken)
    {
        var query = new GetTenantReviewsQuery(tenantId);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPatch(ReviewApprovalRoute)]
    [ProducesResponseType(typeof(ProductReviewDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetReviewApproval(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid reviewId,
        [FromBody] SetProductReviewApprovalRequest request,
        CancellationToken cancellationToken)
    {
        var command = new SetProductReviewApprovalCommand(tenantId, reviewId, request.IsApproved);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpDelete(ReviewByIdRoute)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteReview(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid reviewId,
        CancellationToken cancellationToken)
    {
        var command = new DeleteProductReviewCommand(tenantId, reviewId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, NoContent);
    }
}
