using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Payments.Application.Contracts;
using HPS.Modules.Payments.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Payments.Presentation.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/tenants/{tenantId:guid}/payments")]
public sealed class TenantPaymentsController(ISender sender) : ApiControllerBase(sender)
{
    [HttpGet("config")]
    [ProducesResponseType(typeof(MerchantPaymentConfigDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetConfig(Guid tenantId, CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetMerchantPaymentConfigQuery(tenantId), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPut("config")]
    [ProducesResponseType(typeof(MerchantPaymentConfigDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateConfig(
        Guid tenantId,
        [FromBody] UpdateMerchantPaymentConfigRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new UpdateMerchantPaymentConfigCommand(
                tenantId,
                request.CashOnDeliveryEnabled,
                request.ManualTransferEnabled,
                request.OnlineCardEnabled,
                request.CustomMerchantId,
                request.CustomApiKey,
                request.PaymentInstructions),
            cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet("cards")]
    [ProducesResponseType(typeof(IReadOnlyList<PaymentCardDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCards(Guid tenantId, CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetMerchantCardsQuery(tenantId), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost("cards")]
    [ProducesResponseType(typeof(PaymentCardDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateCard(
        Guid tenantId,
        [FromBody] UpsertPaymentCardRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new CreateMerchantCardCommand(
                tenantId,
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
        Guid tenantId,
        Guid cardId,
        [FromBody] UpsertPaymentCardRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new UpdateMerchantCardCommand(
                tenantId,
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
    public async Task<IActionResult> DeleteCard(Guid tenantId, Guid cardId, CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new DeleteMerchantCardCommand(tenantId, cardId), cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpPost("cards/{cardId:guid}/default")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SetDefaultCard(Guid tenantId, Guid cardId, CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new SetDefaultMerchantCardCommand(tenantId, cardId), cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpGet("transactions")]
    [ProducesResponseType(typeof(PaymentTransactionsPageDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTransactions(
        Guid tenantId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new GetMerchantTransactionsQuery(tenantId, page, pageSize), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost("transactions/{transactionId:guid}/mark-paid")]
    [ProducesResponseType(typeof(PaymentTransactionDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> MarkPaid(Guid tenantId, Guid transactionId, CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new MarkMerchantTransactionPaidCommand(tenantId, transactionId),
            cancellationToken);
        return ToActionResult(result, Ok);
    }
}
