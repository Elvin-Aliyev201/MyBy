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
[Route($"{SuperAdminRoutes.Base}/system")]
public sealed class SuperAdminSystemController(ISender sender) : ApiControllerBase(sender)
{
    [HttpGet("health")]
    [ProducesResponseType(typeof(PlatformSystemHealthResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetHealth(CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new GetPlatformSystemHealthQuery(), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost("cache/flush")]
    [ProducesResponseType(typeof(CacheFlushResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> FlushCache(
        [FromBody] FlushCacheRequest? request = null,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new FlushCacheCommand(request?.TenantId), cancellationToken);
        return ToActionResult(result, Ok);
    }
}
