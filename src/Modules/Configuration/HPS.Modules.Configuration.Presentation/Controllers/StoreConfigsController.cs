using System.Text.Json;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Configuration.Presentation.Controllers;

[ApiController]
[Authorize]
[Route(BaseRoute)]
public sealed class StoreConfigsController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}/configs";
    private const string VersionRoute = "{versionId:guid}";
    private const string ValidateRoute = "{versionId:guid}/validate";
    private const string PublishRoute = "{versionId:guid}/publish";
    private const string CloneRoute = "{versionId:guid}/clone";
    private const string DiffRoute = "{fromVersionId:guid}/diff/{toVersionId:guid}";
    private const string ActiveRoute = "active";

    [HttpPost]
    [ProducesResponseType(typeof(StoreConfigVersionResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpsertDraft(
        [FromRoute] Guid tenantId,
        [FromBody] UpsertDraftConfigRequest request,
        CancellationToken cancellationToken)
    {
        var configJson = request.Config.ValueKind == JsonValueKind.Undefined
            ? string.Empty
            : request.Config.GetRawText();

        var command = new UpsertDraftConfigCommand(tenantId, configJson);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost(ValidateRoute)]
    [ProducesResponseType(typeof(StoreConfigVersionResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Validate(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid versionId,
        CancellationToken cancellationToken)
    {
        var command = new ValidateConfigVersionCommand(tenantId, versionId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost(PublishRoute)]
    [ProducesResponseType(typeof(StoreConfigVersionResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Publish(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid versionId,
        CancellationToken cancellationToken)
    {
        var command = new PublishConfigVersionCommand(tenantId, versionId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost(CloneRoute)]
    [ProducesResponseType(typeof(StoreConfigVersionResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Clone(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid versionId,
        CancellationToken cancellationToken)
    {
        var command = new CloneConfigVersionCommand(tenantId, versionId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(DiffRoute)]
    [ProducesResponseType(typeof(ConfigVersionDiffResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Diff(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid fromVersionId,
        [FromRoute] Guid toVersionId,
        CancellationToken cancellationToken)
    {
        var query = new DiffConfigVersionsQuery(tenantId, fromVersionId, toVersionId);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpDelete(VersionRoute)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> DeleteDraft(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid versionId,
        CancellationToken cancellationToken)
    {
        var command = new DeleteDraftConfigCommand(tenantId, versionId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<StoreConfigVersionResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetVersions(
        [FromRoute] Guid tenantId,
        CancellationToken cancellationToken)
    {
        var query = new GetTenantConfigVersionsQuery(tenantId);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(ActiveRoute)]
    [ProducesResponseType(typeof(StoreConfigVersionResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetActive(
        [FromRoute] Guid tenantId,
        CancellationToken cancellationToken)
    {
        var query = new GetActiveTenantConfigQuery(tenantId);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }
}
