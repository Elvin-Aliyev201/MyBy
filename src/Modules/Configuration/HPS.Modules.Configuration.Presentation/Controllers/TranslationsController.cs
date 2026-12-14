using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Translations.Queries.GetTranslationStatus;
using HPS.Modules.Configuration.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HPS.Modules.Configuration.Presentation.Controllers;

[ApiController]
[AllowAnonymous]
[EnableRateLimiting("api")]
[Route(BaseRoute)]
public sealed class TranslationsController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/translations";
    private const string BatchRoute = "batch";
    private const string StatusRoute = "status";

    [HttpPost(BatchRoute)]
    [ProducesResponseType(typeof(TranslateBatchResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> TranslateBatch(
        [FromBody] TranslateBatchRequest request,
        CancellationToken cancellationToken)
    {
        var command = new TranslateBatchCommand(request.Texts, request.TargetLanguage);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(StatusRoute)]
    [ProducesResponseType(typeof(TranslationStatusResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetStatus(CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetTranslationStatusQuery(), cancellationToken);
        return ToActionResult(result, Ok);
    }
}
