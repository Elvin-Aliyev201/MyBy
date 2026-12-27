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
[Route($"{SuperAdminRoutes.Base}/ai")]
public sealed class SuperAdminAiController(ISender sender) : ApiControllerBase(sender)
{
    [HttpGet("overview")]
    [ProducesResponseType(typeof(PlatformAiOverviewResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAiOverview(
        [FromQuery] int days = 30,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new GetPlatformAiOverviewQuery(days), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPut("settings")]
    [ProducesResponseType(typeof(PlatformAiSettingsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateAiSettings(
        [FromBody] UpdateAiSettingsRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(
            new UpdateAiSettingsCommand(request.AiEnabled, request.DailyQuotaPerTenant, request.Reason),
            cancellationToken);
        return ToActionResult(result, Ok);
    }
}
