using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.PlatformAdmin.Application.Contracts;
using HPS.Modules.PlatformAdmin.Presentation.Constants;
using HPS.Modules.PlatformAdmin.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.PlatformAdmin.Presentation.Controllers;

[ApiController]
[Authorize(Policy = PlatformPolicies.SuperAdminOnly)]
[Route($"{SuperAdminRoutes.Base}/tenants")]
public sealed class SuperAdminTenantsController(ISender sender) : ApiControllerBase(sender)
{
    [HttpGet]
    [ProducesResponseType(typeof(PagedResponse<PlatformTenantSummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTenants(
        [FromQuery] string? search = null,
        [FromQuery] string? status = null,
        [FromQuery] bool? publishedOnly = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(
            new GetPlatformTenantsQuery(search, status, publishedOnly, page, pageSize),
            cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet("{tenantId:guid}")]
    [ProducesResponseType(typeof(PlatformTenantDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTenantDetail(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new GetPlatformTenantDetailQuery(tenantId), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost("{tenantId:guid}/suspend")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SuspendTenant(
        Guid tenantId,
        [FromBody] ReasonRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new SuspendTenantCommand(tenantId, request.Reason), cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpPost("{tenantId:guid}/activate")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ActivateTenant(
        Guid tenantId,
        [FromBody] OptionalReasonRequest? request = null,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(
            new ActivateTenantCommand(tenantId, request?.Reason),
            cancellationToken);
        return ToActionResult(result, NoContent);
    }

    [HttpPost("{tenantId:guid}/config-versions/{versionId:guid}/rollback")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RollbackConfigVersion(
        Guid tenantId,
        Guid versionId,
        [FromBody] ReasonRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(
            new RollbackTenantConfigCommand(tenantId, versionId, request.Reason),
            cancellationToken);
        return ToActionResult(result, NoContent);
    }
}
