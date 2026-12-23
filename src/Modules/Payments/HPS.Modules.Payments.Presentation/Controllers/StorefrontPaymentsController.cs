using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Payments.Application.Contracts;
using HPS.Modules.Payments.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Payments.Presentation.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/v1/storefront/{slug}/payments")]
public sealed class StorefrontPaymentsController(ISender sender) : ApiControllerBase(sender)
{
    [HttpGet("options")]
    [ProducesResponseType(typeof(StorefrontPaymentOptionsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOptions(string slug, CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetStorefrontPaymentOptionsQuery(slug), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost("record")]
    [ProducesResponseType(typeof(PaymentTransactionDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> Record(
        string slug,
        [FromBody] RecordStorefrontPaymentRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new RecordStorefrontPaymentCommand(
                slug,
                request.OrderId,
                request.OrderNumber,
                request.PaymentMethod,
                request.GrossAmount,
                request.Currency,
                request.CardId,
                request.MarkAsPaid),
            cancellationToken);
        return ToActionResult(result, dto => StatusCode(StatusCodes.Status201Created, dto));
    }
}
