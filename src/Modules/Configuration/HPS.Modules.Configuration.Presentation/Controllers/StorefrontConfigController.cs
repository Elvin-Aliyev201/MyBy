using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Presentation.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Configuration.Presentation.Controllers;

[ApiController]
[AllowAnonymous]
[Route(BaseRoute)]
public sealed class StorefrontConfigController(ISender sender) : ConfigurationApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/storefront/{slug}/config";

    [HttpGet]
    [ProducesResponseType(typeof(StorefrontConfigResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetBySlug(
        [FromRoute] string slug,
        CancellationToken cancellationToken)
    {
        var query = new GetStorefrontConfigBySlugQuery(slug);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }
}
