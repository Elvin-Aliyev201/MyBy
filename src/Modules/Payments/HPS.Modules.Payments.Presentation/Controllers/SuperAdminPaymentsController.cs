using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Payments.Application.Contracts;
using HPS.Modules.Payments.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Payments.Presentation.Controllers;

[ApiController]
[Authorize(Policy = PlatformPolicies.SuperAdminOnly)]
[Route("api/v1/superadmin/payments")]
public sealed class SuperAdminPaymentsController(ISender sender) : ApiControllerBase(sender)
{
    [HttpGet("config")]
    [ProducesResponseType(typeof(PlatformPaymentConfigDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetConfig(CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetPlatformPaymentConfigQuery(), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPut("config")]
    [ProducesResponseType(typeof(PlatformPaymentConfigDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateConfig(
        [FromBody] UpdatePlatformPaymentConfigRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new UpdatePlatformPaymentConfigCommand(
                request.Provider,
                request.CommissionPercent,
                request.MerchantId,
                request.ApiKey,
                request.SecretKey,
                request.WebhookSecret,
                request.IsSandboxMode,
                request.DefaultInstructions),
            cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet("cards")]
    [ProducesResponseType(typeof(IReadOnlyList<PaymentCardDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCards(CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetPlatformCardsQuery(), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost("cards")]
    [ProducesResponseType(typeof(PaymentCardDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateCard(
        [FromBody] UpsertPaymentCardRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new CreatePlatformCardCommand(
                request.BankName,
                request.CardHolderName,
                request.CardNumber,
                request.Iban,
                request.Currency,
                request.IsDefault,
                request.IsActive),
            cancellationToken);
        return ToActionResult(result, dto => StatusCode(StatusCodes.Status201Created, dto));
    }

    [HttpPut("cards/{cardId:guid}")]
    [ProducesResponseType(typeof(PaymentCardDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateCard(
        Guid cardId,
        [FromBody] UpsertPaymentCardRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new UpdatePlatformCardCommand(
                cardId,
                request.BankName,
                request.CardHolderName,
                request.CardNumber,
                request.Iban,
                request.Currency,
                request.IsActive),
            cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpDelete("cards/{cardId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteCard(Guid cardId, CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new DeletePlatformCardCommand(cardId), cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpPost("cards/{cardId:guid}/default")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SetDefaultCard(Guid cardId, CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new SetDefaultPlatformCardCommand(cardId), cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpGet("transactions")]
    [ProducesResponseType(typeof(PaymentTransactionsPageDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTransactions(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new GetPlatformTransactionsQuery(page, pageSize), cancellationToken);
        return ToActionResult(result, Ok);
    }
}
