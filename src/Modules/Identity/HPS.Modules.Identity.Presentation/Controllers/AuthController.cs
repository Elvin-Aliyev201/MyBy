using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Identity.Application.Contracts;
using HPS.Modules.Identity.Domain.Errors;
using HPS.Modules.Identity.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HPS.Modules.Identity.Presentation.Controllers;

[ApiController]
[EnableRateLimiting("sensitive")]
[Route(BaseRoute)]
public sealed class AuthController(
    ISender sender,
    ICurrentUserContext currentUserContext) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/auth";
    private const string RegisterRoute = "register";
    private const string LoginRoute = "login";
    private const string RefreshRoute = "refresh";
    private const string LogoutRoute = "logout";
    private const string MeRoute = "me";
    private const string ChangePasswordRoute = "change-password";

    [AllowAnonymous]
    [HttpPost(RegisterRoute)]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Register(
        [FromBody] RegisterRequest request,
        CancellationToken cancellationToken)
    {
        var command = new RegisterCommand(
            request.Email,
            request.Password,
            request.FullName,
            null,
            GetClientIpAddress());

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, response => CreatedAtAction(nameof(Me), response));
    }

    [AllowAnonymous]
    [HttpPost(LoginRoute)]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        var command = new LoginCommand(
            request.Email,
            request.Password,
            GetClientIpAddress());

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [AllowAnonymous]
    [HttpPost(RefreshRoute)]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> Refresh(
        [FromBody] RefreshTokenRequest request,
        CancellationToken cancellationToken)
    {
        var command = new RefreshTokenCommand(
            request.RefreshToken,
            GetClientIpAddress());

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [AllowAnonymous]
    [HttpPost(LogoutRoute)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Logout(
        [FromBody] RevokeTokenRequest request,
        CancellationToken cancellationToken)
    {
        var command = new RevokeTokenCommand(
            request.RefreshToken,
            GetClientIpAddress());

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [Authorize]
    [HttpGet(MeRoute)]
    [ProducesResponseType(typeof(UserProfileResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Me(CancellationToken cancellationToken)
    {
        if (currentUserContext.UserId is not { } userId)
        {
            return HandleFailure(Result.Failure(IdentityErrors.InvalidCredentials));
        }

        var result = await Sender.SendAsync(new GetCurrentUserQuery(userId), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [Authorize]
    [HttpPut(MeRoute)]
    [ProducesResponseType(typeof(UserProfileResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateMe(
        [FromBody] UpdateProfileRequest request,
        CancellationToken cancellationToken)
    {
        if (currentUserContext.UserId is not { } userId)
        {
            return HandleFailure(Result.Failure(IdentityErrors.InvalidCredentials));
        }

        var command = new UpdateProfileCommand(userId, request.FullName, request.AvatarUrl);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [Authorize]
    [HttpPost(ChangePasswordRoute)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePasswordRequest request,
        CancellationToken cancellationToken)
    {
        if (currentUserContext.UserId is not { } userId)
        {
            return HandleFailure(Result.Failure(IdentityErrors.InvalidCredentials));
        }

        var command = new ChangePasswordCommand(userId, request.CurrentPassword, request.NewPassword);
        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, NoContent);
    }

    private string? GetClientIpAddress() =>
        HttpContext.Connection.RemoteIpAddress?.ToString();
}
