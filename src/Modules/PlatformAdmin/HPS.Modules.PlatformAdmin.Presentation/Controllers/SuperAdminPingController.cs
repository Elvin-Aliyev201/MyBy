using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.PlatformAdmin.Application.Contracts;
using HPS.Modules.PlatformAdmin.Presentation.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.PlatformAdmin.Presentation.Controllers;

[ApiController]
[Authorize(Policy = PlatformPolicies.SuperAdminOnly)]
[Route(SuperAdminRoutes.Base)]
public sealed class SuperAdminPingController(ISender sender) : ApiControllerBase(sender)
{
    [HttpGet("ping")]
    [ProducesResponseType(typeof(PlatformPingResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Ping(CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetPlatformPingQuery(), cancellationToken);
        return ToActionResult(result, Ok);
    }
}
