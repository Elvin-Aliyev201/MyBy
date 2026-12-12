using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Configuration.Application.Contracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Configuration.Presentation.Controllers;

[ApiController]
[AllowAnonymous]
[Route(BaseRoute)]
public sealed class LayoutSlotsController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/layout-slots";

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<LayoutSlotResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetLayoutSlotsQuery(), cancellationToken);
        return ToActionResult(result, Ok);
    }
}
