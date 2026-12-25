using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Ai.Presentation.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/ai")]
public sealed class AiPlatformController(ISender sender) : ApiControllerBase(sender)
{
    [HttpGet("health")]
    [ProducesResponseType(typeof(AiEngineHealthResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetHealth(CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetAiEngineHealthQuery(), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost("ask")]
    [ProducesResponseType(typeof(AiAskPlatformResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Ask(
        [FromBody] AskPlatformRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new AskPlatformQuestionCommand(request.Prompt, request.PreferredLocale, request.TenantId),
            cancellationToken);

        return ToActionResult(result, Ok);
    }
}
