using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Team.Commands.AddTenantMember;
using HPS.Modules.Configuration.Application.Features.Team.Commands.RemoveTenantMember;
using HPS.Modules.Configuration.Application.Features.Team.Commands.UpdateTenantMember;
using HPS.Modules.Configuration.Application.Features.Team.Queries.GetMyTenantAccess;
using HPS.Modules.Configuration.Application.Features.Team.Queries.GetTenantAuditLogs;
using HPS.Modules.Configuration.Application.Features.Team.Queries.GetTenantMembers;
using HPS.Modules.Configuration.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Configuration.Presentation.Controllers;

[ApiController]
[Authorize]
[Route(BaseRoute)]
public sealed class TenantTeamController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}";
    private const string MyAccessRoute = "my-access";
    private const string TeamRoute = "team";
    private const string TeamMemberRoute = "team/{memberId:guid}";
    private const string AuditLogsRoute = "audit-logs";

    [HttpGet(MyAccessRoute)]
    [ProducesResponseType(typeof(TenantAccessResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetMyAccess(
        [FromRoute] Guid tenantId,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetMyTenantAccessQuery(tenantId), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(TeamRoute)]
    [ProducesResponseType(typeof(IReadOnlyList<TenantMemberResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTeamMembers(
        [FromRoute] Guid tenantId,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetTenantMembersQuery(tenantId), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost(TeamRoute)]
    [ProducesResponseType(typeof(TenantMemberResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> AddTeamMember(
        [FromRoute] Guid tenantId,
        [FromBody] AddTenantMemberRequest request,
        CancellationToken cancellationToken)
    {
        var command = new AddTenantMemberCommand(
            tenantId,
            request.Email,
            request.Role,
            request.Permissions);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, response => CreatedAtAction(nameof(GetTeamMembers), new { tenantId }, response));
    }

    [HttpPut(TeamMemberRoute)]
    [ProducesResponseType(typeof(TenantMemberResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateTeamMember(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid memberId,
        [FromBody] UpdateTenantMemberRequest request,
        CancellationToken cancellationToken)
    {
        var command = new UpdateTenantMemberCommand(
            tenantId,
            memberId,
            request.Role,
            request.Permissions,
            request.Status);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpDelete(TeamMemberRoute)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RemoveTeamMember(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid memberId,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new RemoveTenantMemberCommand(tenantId, memberId), cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpGet(AuditLogsRoute)]
    [ProducesResponseType(typeof(PagedAuditLogsResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAuditLogs(
        [FromRoute] Guid tenantId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25,
        [FromQuery] string? action = null,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(
            new GetTenantAuditLogsQuery(tenantId, page, pageSize, action),
            cancellationToken);
        return ToActionResult(result, Ok);
    }
}
