using System.Text;
using HPS.Modules.Payments.Application.Abstractions;
using HPS.Modules.Payments.Domain.Errors;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Payments.Presentation.Controllers;

[ApiController]
[AllowAnonymous]
public sealed class PaymentWebhooksController(IPaymentGatewayFactory gatewayFactory) : ControllerBase
{
    [HttpPost("/api/v1/webhooks/payments/{provider}")]
    [ProducesResponseType(typeof(GatewayWebhookResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> HandleWebhook(string provider, CancellationToken cancellationToken)
    {
        var gatewayProvider = gatewayFactory.Resolve(provider);
        if (gatewayProvider is null)
        {
            return NotFound(new
            {
                code = PaymentsErrors.GatewayProviderNotFound.Code,
                description = PaymentsErrors.GatewayProviderNotFound.Description
            });
        }

        using var reader = new StreamReader(Request.Body, Encoding.UTF8);
        var rawBody = await reader.ReadToEndAsync(cancellationToken);

        var headers = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (var header in Request.Headers)
        {
            headers[header.Key] = header.Value.ToString();
        }

        var result = await gatewayProvider.VerifyWebhookAsync(
            new GatewayWebhookRequest(rawBody, headers),
            cancellationToken);

        if (result.IsFailure)
        {
            return BadRequest(new
            {
                code = result.Error.Code,
                description = result.Error.Description
            });
        }

        return Ok(result.Value);
    }
}
