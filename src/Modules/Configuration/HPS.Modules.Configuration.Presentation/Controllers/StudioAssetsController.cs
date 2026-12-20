using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Configuration.Application.Contracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Configuration.Presentation.Controllers;

[ApiController]
[Authorize]
[Route(BaseRoute)]
public sealed class StudioAssetsController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/studio/assets";

    [HttpGet("fonts")]
    [ProducesResponseType(typeof(IReadOnlyList<FontCatalogItem>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFonts(
        [FromQuery] string? search,
        [FromQuery] string? category,
        [FromQuery] bool? azerbaijaniOnly,
        [FromQuery] bool? cyrillicOnly,
        CancellationToken cancellationToken)
    {
        var query = new GetFontCatalogQuery(search, category, azerbaijaniOnly, cyrillicOnly);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }
}
