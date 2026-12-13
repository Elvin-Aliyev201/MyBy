using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Orders.Presentation.Controllers;

[ApiController]
[Authorize]
[Route(BaseRoute)]
public sealed class CouponsController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}/coupons";
    private const string CouponByIdRoute = "{couponId:guid}";
    private const string CouponActiveRoute = "{couponId:guid}/active";

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<CouponResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetCoupons(
        [FromRoute] Guid tenantId,
        CancellationToken cancellationToken)
    {
        var query = new GetTenantCouponsQuery(tenantId);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost]
    [ProducesResponseType(typeof(CouponResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateCoupon(
        [FromRoute] Guid tenantId,
        [FromBody] CreateCouponRequest request,
        CancellationToken cancellationToken)
    {
        var command = new CreateCouponCommand(
            tenantId,
            request.Code,
            request.DiscountType,
            request.DiscountValue,
            request.MinOrderAmount,
            request.MaxUsageCount,
            request.ExpiresAtUtc,
            request.IsActive);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(
            result,
            response => CreatedAtAction(nameof(GetCoupons), new { tenantId }, response));
    }

    [HttpPatch(CouponActiveRoute)]
    [ProducesResponseType(typeof(CouponResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetCouponActive(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid couponId,
        [FromBody] SetCouponActiveRequest request,
        CancellationToken cancellationToken)
    {
        var command = new SetCouponActiveCommand(tenantId, couponId, request.IsActive);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpDelete(CouponByIdRoute)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteCoupon(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid couponId,
        CancellationToken cancellationToken)
    {
        var command = new DeleteCouponCommand(tenantId, couponId);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, NoContent);
    }
}
