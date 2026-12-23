using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Domain.Enums;
using HPS.Modules.Orders.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Orders.Presentation.Controllers;

[ApiController]
[Authorize]
[Route(BaseRoute)]
public sealed class OrdersController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}/orders";
    private const string OrderByIdRoute = "{orderId:guid}";
    private const string OrderStatusRoute = "{orderId:guid}/status";
    private const string BulkStatusRoute = "bulk-status";
    private const string OrderInvoicePdfRoute = "{orderId:guid}/invoice-pdf";
    private const string PdfContentType = "application/pdf";

    [HttpGet]
    [ProducesResponseType(typeof(OrdersPagedResponse<OrderResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetOrders(
        [FromRoute] Guid tenantId,
        [FromQuery] OrderStatus? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var query = new GetTenantOrdersQuery(tenantId, status, page, pageSize);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(OrderByIdRoute)]
    [ProducesResponseType(typeof(OrderResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetOrderById(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid orderId,
        CancellationToken cancellationToken)
    {
        var query = new GetTenantOrderByIdQuery(tenantId, orderId);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPatch(OrderStatusRoute)]
    [ProducesResponseType(typeof(OrderResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateStatus(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid orderId,
        [FromBody] UpdateOrderStatusRequest request,
        CancellationToken cancellationToken)
    {
        var command = new UpdateOrderStatusCommand(tenantId, orderId, request.Status);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost(BulkStatusRoute)]
    [ProducesResponseType(typeof(BulkUpdateOrderStatusResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> BulkUpdateStatus(
        [FromRoute] Guid tenantId,
        [FromBody] BulkUpdateOrderStatusRequest request,
        CancellationToken cancellationToken)
    {
        var command = new BulkUpdateOrderStatusCommand(tenantId, request.OrderIds, request.Status);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(OrderInvoicePdfRoute)]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetOrderInvoicePdf(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid orderId,
        CancellationToken cancellationToken)
    {
        var query = new GetOrderInvoicePdfQuery(tenantId, orderId);
        var result = await Sender.SendAsync(query, cancellationToken);
        if (result.IsFailure)
        {
            return ToActionResult(result, Ok);
        }

        return File(result.Value.Content, PdfContentType, result.Value.FileName);
    }
}
