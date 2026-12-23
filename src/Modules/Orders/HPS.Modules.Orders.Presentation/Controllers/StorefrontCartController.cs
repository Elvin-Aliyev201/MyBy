using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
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
public sealed class StorefrontCartController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/storefront/{slug}/cart";
    private const string ItemsRoute = "items";
    private const string ItemByProductIdRoute = "items/{productId:guid}";
    private const string CheckoutRoute = "checkout";
    private const string CartSessionHeader = "X-Cart-Session";
    private const string CustomerSessionHeader = "X-Customer-Session";
    private const string MissingCartSessionErrorCode = "Orders.MissingCartSession";
    private const string MissingCartSessionMessage = "The 'X-Cart-Session' header is required and must be between 16 and 128 characters.";
    private const int MinSessionTokenLength = 16;
    private const int MaxSessionTokenLength = 128;

    [HttpGet]
    [ProducesResponseType(typeof(CartResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetCart(
        [FromRoute] string slug,
        CancellationToken cancellationToken)
    {
        if (!TryGetSessionToken(out var sessionToken))
        {
            return MissingSessionProblem();
        }

        var query = new GetCartQuery(slug, sessionToken);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost(ItemsRoute)]
    [ProducesResponseType(typeof(CartResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddItem(
        [FromRoute] string slug,
        [FromBody] AddCartItemRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetSessionToken(out var sessionToken))
        {
            return MissingSessionProblem();
        }

        var command = new AddCartItemCommand(
            slug,
            sessionToken,
            request.ProductId,
            request.Quantity,
            request.VariantId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPut(ItemByProductIdRoute)]
    [ProducesResponseType(typeof(CartResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateItem(
        [FromRoute] string slug,
        [FromRoute] Guid productId,
        [FromBody] UpdateCartItemRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetSessionToken(out var sessionToken))
        {
            return MissingSessionProblem();
        }

        var command = new UpdateCartItemCommand(
            slug,
            sessionToken,
            productId,
            request.Quantity,
            request.VariantId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpDelete(ItemByProductIdRoute)]
    [ProducesResponseType(typeof(CartResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RemoveItem(
        [FromRoute] string slug,
        [FromRoute] Guid productId,
        [FromQuery] Guid? variantId = null,
        CancellationToken cancellationToken = default)
    {
        if (!TryGetSessionToken(out var sessionToken))
        {
            return MissingSessionProblem();
        }

        var command = new RemoveCartItemCommand(slug, sessionToken, productId, variantId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost(CheckoutRoute)]
    [EnableRateLimiting("sensitive")]
    [ProducesResponseType(typeof(OrderResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Checkout(
        [FromRoute] string slug,
        [FromBody] CheckoutCartRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetSessionToken(out var sessionToken))
        {
            return MissingSessionProblem();
        }

        var customerSessionToken = TryGetOptionalHeader(CustomerSessionHeader);

        var command = new CheckoutCartCommand(
            slug,
            sessionToken,
            request.CustomerName,
            request.CustomerPhone,
            request.CustomerEmail,
            request.ShippingAddress,
            request.Notes,
            request.PaymentMethod,
            request.CouponCode,
            request.ShippingMethodId,
            customerSessionToken);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(
            result,
            response => CreatedAtAction(
                nameof(StorefrontOrdersController.GetByOrderNumber),
                "StorefrontOrders",
                new { slug, orderNumber = response.OrderNumber, phone = response.CustomerPhone },
                response));
    }

    private bool TryGetSessionToken(out string sessionToken)
    {
        if (Request.Headers.TryGetValue(CartSessionHeader, out var values))
        {
            var raw = values.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(raw))
            {
                var trimmed = raw.Trim();
                if (trimmed.Length is >= MinSessionTokenLength and <= MaxSessionTokenLength)
                {
                    sessionToken = trimmed;
                    return true;
                }
            }
        }

        sessionToken = string.Empty;
        return false;
    }

    private string? TryGetOptionalHeader(string headerName)
    {
        if (Request.Headers.TryGetValue(headerName, out var values))
        {
            var raw = values.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(raw))
            {
                return raw.Trim();
            }
        }

        return null;
    }

    private IActionResult MissingSessionProblem() =>
        HandleFailure(Result.Failure(Error.Validation(MissingCartSessionErrorCode, MissingCartSessionMessage)));
}
