using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.PlatformAdmin.Application.Contracts;
using HPS.Modules.PlatformAdmin.Presentation.Constants;
using HPS.Modules.PlatformAdmin.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.PlatformAdmin.Presentation.Controllers;

[ApiController]
[Authorize(Policy = PlatformPolicies.SuperAdminOnly)]
[Route($"{SuperAdminRoutes.Base}/users")]
public sealed class SuperAdminUsersController(ISender sender) : ApiControllerBase(sender)
{
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<PlatformUserSummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUsers(
        [FromQuery] string? search = null,
        [FromQuery] string? status = null,
        [FromQuery] string? role = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(
            new GetPlatformUsersQuery(search, status, role, page, pageSize),
            cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost("{userId:guid}/suspend")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SuspendUser(
        Guid userId,
        [FromBody] ReasonRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new SuspendUserCommand(userId, request.Reason), cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpPost("{userId:guid}/activate")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ActivateUser(
        Guid userId,
        [FromBody] OptionalReasonRequest? request = null,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new ActivateUserCommand(userId, request?.Reason), cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpPut("{userId:guid}/role")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ChangeUserRole(
        Guid userId,
        [FromBody] ChangeUserRoleRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(
            new ChangeUserRoleCommand(userId, request.Role, request.Reason),
            cancellationToken);
        return ToActionResult(result, NoContent);
    }
}
