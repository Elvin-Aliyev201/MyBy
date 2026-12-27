using System.Text;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Ai.Presentation.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/ai")]
public sealed class AiPlatformController(
    ISender sender,
    IAiEngineClient engineClient,
    IStoreContextProvider storeContextProvider) : ApiControllerBase(sender)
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

    [HttpPost("ask/stream")]
    public async Task AskStream(
        [FromBody] AskPlatformRequest request,
        CancellationToken cancellationToken)
    {
        Response.Headers.ContentType = "text/event-stream; charset=utf-8";
        Response.Headers.CacheControl = "no-cache";
        Response.Headers.Connection = "keep-alive";

        StoreContextSnapshot? storeContext = null;
        if (request.TenantId is { } tenantId && tenantId != Guid.Empty)
        {
            storeContext = await storeContextProvider.GetSnapshotAsync(tenantId, cancellationToken);
        }

        var streamRequest = new AiEngineAskStreamRequest(
            request.Prompt,
            request.PreferredLocale,
            storeContext);

        await engineClient.StreamAskAsync(
            streamRequest,
            async (line, ct) =>
            {
                var bytes = Encoding.UTF8.GetBytes($"{line}\n\n");
                await Response.Body.WriteAsync(bytes, ct);
                await Response.Body.FlushAsync(ct);
            },
            cancellationToken);
    }
}
