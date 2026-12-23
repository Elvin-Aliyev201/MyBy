using HPS.Api.Services;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HPS.Api.Controllers;

[ApiController]
[Authorize]
[EnableRateLimiting("api")]
[Route(BaseRoute)]
public sealed class MediaController(
    ITenantAccessService tenantAccessService,
    ICurrentUserContext currentUserContext,
    LocalMediaStorageService mediaStorageService) : ControllerBase
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}/media";
    private const string UploadMyAvatarRoute = "/api/v1/auth/me/avatar";

    [HttpPost(UploadMyAvatarRoute)]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(LocalMediaStorageService.MaxFileSizeBytes)]
    [ProducesResponseType(typeof(MediaUploadResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> UploadMyAvatar(
        IFormFile file,
        CancellationToken cancellationToken)
    {
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return Problem(
                statusCode: StatusCodes.Status401Unauthorized,
                title: "Unauthorized",
                detail: "Authentication is required to upload an avatar.");
        }

        var saveResult = await mediaStorageService.SaveImageAsync(userId.Value, file, cancellationToken);
        if (saveResult.IsFailure)
        {
            return Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Validation Error",
                detail: saveResult.Error.Description);
        }

        return Created(saveResult.Value.Url, saveResult.Value);
    }

    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(LocalMediaStorageService.MaxFileSizeBytes)]
    [ProducesResponseType(typeof(MediaUploadResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UploadImage(
        [FromRoute] Guid tenantId,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return Problem(
                statusCode: StatusCodes.Status401Unauthorized,
                title: "Unauthorized",
                detail: "Authentication is required to upload media.");
        }

        var decision = await tenantAccessService.CheckAccessAsync(
            tenantId,
            userId.Value,
            requiredPermission: null,
            cancellationToken);

        if (!decision.TenantExists)
        {
            return Problem(
                statusCode: StatusCodes.Status404NotFound,
                title: "Not Found",
                detail: "The requested tenant was not found.");
        }

        var canUploadMedia = decision.IsOwner ||
            (decision.HasAccess &&
             (decision.Permissions.Contains(TenantPermissions.CatalogManage) ||
              decision.Permissions.Contains(TenantPermissions.StudioManage) ||
              decision.Permissions.Contains(TenantPermissions.SettingsManage)));

        if (!canUploadMedia)
        {
            return Problem(
                statusCode: StatusCodes.Status403Forbidden,
                title: "Forbidden",
                detail: "You do not have permission to upload media for this tenant.");
        }

        var saveResult = await mediaStorageService.SaveImageAsync(tenantId, file, cancellationToken);
        if (saveResult.IsFailure)
        {
            return Problem(
                statusCode: StatusCodes.Status400BadRequest,
                title: "Validation Error",
                detail: saveResult.Error.Description);
        }

        return Created(saveResult.Value.Url, saveResult.Value);
    }
}
