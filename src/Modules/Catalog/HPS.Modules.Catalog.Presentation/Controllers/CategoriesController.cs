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
public sealed class CategoriesController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}/categories";
    private const string CategoryByIdRoute = "{categoryId:guid}";

    [HttpPost]
    [ProducesResponseType(typeof(CategoryResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateCategory(
        [FromRoute] Guid tenantId,
        [FromBody] CreateCategoryRequest request,
        CancellationToken cancellationToken)
    {
        var command = new CreateCategoryCommand(
            tenantId,
            request.ParentId,
            request.Slug,
            request.DisplayName,
            request.SortOrder,
            request.IsActive);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, response => CreatedAtAction(nameof(GetCategories), new { tenantId }, response));
    }

    [HttpPut(CategoryByIdRoute)]
    [ProducesResponseType(typeof(CategoryResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateCategory(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid categoryId,
        [FromBody] UpdateCategoryRequest request,
        CancellationToken cancellationToken)
    {
        var command = new UpdateCategoryCommand(
            tenantId,
            categoryId,
            request.ParentId,
            request.Slug,
            request.DisplayName,
            request.SortOrder,
            request.IsActive);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpDelete(CategoryByIdRoute)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteCategory(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid categoryId,
        CancellationToken cancellationToken)
    {
        var command = new DeleteCategoryCommand(tenantId, categoryId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<CategoryResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetCategories(
        [FromRoute] Guid tenantId,
        CancellationToken cancellationToken)
    {
        var query = new GetCategoriesQuery(tenantId);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }
}
