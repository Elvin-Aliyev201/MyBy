using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Orders.Application.Contracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Orders.Presentation.Controllers;

[ApiController]
[AllowAnonymous]
[Route(BaseRoute)]
public sealed class StorefrontOrdersController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/storefront/{slug}/orders";
    private const string OrderNumberRoute = "{orderNumber}";

    [HttpGet(OrderNumberRoute)]
    [ProducesResponseType(typeof(OrderResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetByOrderNumber(
        [FromRoute] string slug,
        [FromRoute] string orderNumber,
        [FromQuery] string phone,
        CancellationToken cancellationToken)
    {
        var query = new GetStorefrontOrderByNumberQuery(slug, orderNumber, phone);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }
}
