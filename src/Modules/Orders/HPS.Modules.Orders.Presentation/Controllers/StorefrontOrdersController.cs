using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HPS.Modules.Orders.Presentation.Controllers;

[ApiController]
[AllowAnonymous]
[Route(BaseRoute)]
public sealed class StorefrontOrdersController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/storefront/{slug}/orders";
    private const string OrderNumberRoute = "{orderNumber}";
    private const string ValidateCouponRoute = "~/api/v1/storefront/{slug}/coupons/validate";

    [HttpGet(OrderNumberRoute)]
    [EnableRateLimiting("sensitive")]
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

    [HttpPost(ValidateCouponRoute)]
    [EnableRateLimiting("sensitive")]
    [ProducesResponseType(typeof(ValidateCouponResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ValidateCoupon(
        [FromRoute] string slug,
        [FromBody] ValidateCouponRequest request,
        CancellationToken cancellationToken)
    {
        var query = new ValidateStorefrontCouponQuery(slug, request.Code, request.Subtotal);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }
}
