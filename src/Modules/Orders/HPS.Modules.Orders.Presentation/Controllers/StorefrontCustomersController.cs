using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Domain.Errors;
using HPS.Modules.Orders.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HPS.Modules.Orders.Presentation.Controllers;

[ApiController]
[AllowAnonymous]
[Route(BaseRoute)]
public sealed class StorefrontCustomersController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/storefront/{slug}/customers";
    private const string RegisterRoute = "register";
    private const string LoginRoute = "login";
    private const string LogoutRoute = "logout";
    private const string MeRoute = "me";
    private const string CustomerSessionHeader = "X-Customer-Session";

    [HttpPost(RegisterRoute)]
    [EnableRateLimiting("sensitive")]
    [ProducesResponseType(typeof(StoreCustomerAuthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register(
        [FromRoute] string slug,
        [FromBody] RegisterStoreCustomerRequest request,
        CancellationToken cancellationToken)
    {
        var command = new RegisterStoreCustomerCommand(
            slug,
            request.FullName,
            request.Email,
            request.Phone,
            request.Password,
            request.DefaultAddress);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(
            result,
            response => CreatedAtAction(nameof(GetMe), new { slug }, response));
    }

    [HttpPost(LoginRoute)]
    [EnableRateLimiting("sensitive")]
    [ProducesResponseType(typeof(StoreCustomerAuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Login(
        [FromRoute] string slug,
        [FromBody] LoginStoreCustomerRequest request,
        CancellationToken cancellationToken)
    {
        var command = new LoginStoreCustomerCommand(slug, request.Email, request.Password);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost(LogoutRoute)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Logout(
        [FromRoute] string slug,
        CancellationToken cancellationToken)
    {
        if (!TryGetCustomerSessionToken(out var sessionToken))
        {
            return HandleFailure(Result.Failure(OrdersErrors.CustomerSessionInvalid));
        }

        var command = new LogoutStoreCustomerCommand(slug, sessionToken);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpGet(MeRoute)]
    [ProducesResponseType(typeof(StoreCustomerMeResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetMe(
        [FromRoute] string slug,
        CancellationToken cancellationToken)
    {
        if (!TryGetCustomerSessionToken(out var sessionToken))
        {
            return HandleFailure(Result.Failure(OrdersErrors.CustomerSessionInvalid));
        }

        var query = new GetStoreCustomerMeQuery(slug, sessionToken);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPut(MeRoute)]
    [EnableRateLimiting("sensitive")]
    [ProducesResponseType(typeof(StoreCustomerMeResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateMe(
        [FromRoute] string slug,
        [FromBody] UpdateStoreCustomerMeRequest request,
        CancellationToken cancellationToken)
    {
        if (!TryGetCustomerSessionToken(out var sessionToken))
        {
            return HandleFailure(Result.Failure(OrdersErrors.CustomerSessionInvalid));
        }

        var command = new UpdateStoreCustomerMeCommand(
            slug,
            sessionToken,
            request.FullName,
            request.Phone,
            request.DefaultAddress);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    private bool TryGetCustomerSessionToken(out string sessionToken)
    {
        if (Request.Headers.TryGetValue(CustomerSessionHeader, out var values))
        {
            var raw = values.FirstOrDefault();
            if (!string.IsNullOrWhiteSpace(raw))
            {
                sessionToken = raw.Trim();
                return true;
            }
        }

        sessionToken = string.Empty;
        return false;
    }
}
