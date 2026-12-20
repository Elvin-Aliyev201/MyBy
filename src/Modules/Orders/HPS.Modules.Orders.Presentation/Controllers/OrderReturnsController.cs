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
public sealed class OrderReturnsController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}/orders";
    private const string TenantReturnsRoute = "returns";
    private const string OrderReturnsRoute = "{orderId:guid}/returns";
    private const string ReturnStatusRoute = "returns/{returnId:guid}/status";

    [HttpGet(TenantReturnsRoute)]
    [ProducesResponseType(typeof(IReadOnlyList<OrderReturnResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTenantReturns(
        [FromRoute] Guid tenantId,
        [FromQuery] OrderReturnStatus? status = null,
        [FromQuery] Guid? orderId = null,
        CancellationToken cancellationToken = default)
    {
        var query = new GetTenantOrderReturnsQuery(tenantId, status, orderId);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(OrderReturnsRoute)]
    [ProducesResponseType(typeof(IReadOnlyList<OrderReturnResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetReturnsByOrder(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid orderId,
        CancellationToken cancellationToken = default)
    {
        var query = new GetOrderReturnsByOrderQuery(tenantId, orderId);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost(OrderReturnsRoute)]
    [ProducesResponseType(typeof(OrderReturnResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateReturn(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid orderId,
        [FromBody] CreateOrderReturnRequest request,
        CancellationToken cancellationToken = default)
    {
        var items = request.Items
            .Select(i => new CreateOrderReturnItemInput(i.OrderItemId, i.Quantity))
            .ToList();

        var command = new CreateOrderReturnCommand(
            tenantId,
            orderId,
            request.Reason,
            request.RestockItems,
            items);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, response => StatusCode(StatusCodes.Status201Created, response));
    }

    [HttpPatch(ReturnStatusRoute)]
    [ProducesResponseType(typeof(OrderReturnResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> UpdateReturnStatus(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid returnId,
        [FromBody] UpdateOrderReturnStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var command = new UpdateOrderReturnStatusCommand(
            tenantId,
            returnId,
            request.Status,
            request.AdminNotes);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }
}
