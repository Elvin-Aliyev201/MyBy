using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Presentation.Common;
using HPS.Modules.Catalog.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Catalog.Presentation.Controllers;

[ApiController]
[Authorize]
[Route(BaseRoute)]
public sealed class AttributesController(ISender sender) : CatalogApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}/attributes";
    private const string AttributeByIdRoute = "{attributeId:guid}";

    [HttpPost]
    [ProducesResponseType(typeof(AttributeDefinitionResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateAttribute(
        [FromRoute] Guid tenantId,
        [FromBody] CreateAttributeDefinitionRequest request,
        CancellationToken cancellationToken)
    {
        var command = new CreateAttributeDefinitionCommand(
            tenantId,
            request.Key,
            request.DisplayName,
            request.DataType,
            request.Unit,
            request.Options,
            request.RangeBounds,
            request.CategoryScope,
            request.IsFilterable,
            request.IsSearchable,
            request.IsRequired);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, response => CreatedAtAction(nameof(GetAttributes), new { tenantId }, response));
    }

    [HttpPut(AttributeByIdRoute)]
    [ProducesResponseType(typeof(AttributeDefinitionResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateAttribute(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid attributeId,
        [FromBody] UpdateAttributeDefinitionRequest request,
        CancellationToken cancellationToken)
    {
        var command = new UpdateAttributeDefinitionCommand(
            tenantId,
            attributeId,
            request.DisplayName,
            request.DataType,
            request.Unit,
            request.Options,
            request.RangeBounds,
            request.CategoryScope,
            request.IsFilterable,
            request.IsSearchable,
            request.IsRequired);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpDelete(AttributeByIdRoute)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteAttribute(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid attributeId,
        CancellationToken cancellationToken)
    {
        var command = new DeleteAttributeDefinitionCommand(tenantId, attributeId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<AttributeDefinitionResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAttributes(
        [FromRoute] Guid tenantId,
        CancellationToken cancellationToken)
    {
        var query = new GetAttributeDefinitionsQuery(tenantId);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }
}
