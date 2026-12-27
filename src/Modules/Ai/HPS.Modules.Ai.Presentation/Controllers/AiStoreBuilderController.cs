using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Ai.Presentation.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/tenants/{tenantId:guid}/ai")]
public sealed class AiStoreBuilderController(ISender sender) : ApiControllerBase(sender)
{
    [HttpGet("health")]
    [ProducesResponseType(typeof(AiEngineHealthResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetHealth(CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetAiEngineHealthQuery(), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet("sessions")]
    [ProducesResponseType(typeof(IReadOnlyList<AiSessionSummaryResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSessions(
        Guid tenantId,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(new GetAiSessionsQuery(tenantId), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost("sessions")]
    [ProducesResponseType(typeof(AiSessionSummaryResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateSession(
        Guid tenantId,
        [FromBody] CreateAiSessionRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new CreateAiSessionCommand(tenantId, request.Title),
            cancellationToken);

        return ToActionResult(
            result,
            value => CreatedAtAction(
                nameof(GetSessionDetail),
                new { tenantId, sessionId = value.Id },
                value));
    }

    [HttpGet("sessions/{sessionId:guid}")]
    [ProducesResponseType(typeof(AiSessionDetailResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSessionDetail(
        Guid tenantId,
        Guid sessionId,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new GetAiSessionDetailQuery(tenantId, sessionId),
            cancellationToken);

        return ToActionResult(result, Ok);
    }

    [HttpPost("sessions/{sessionId:guid}/messages")]
    [ProducesResponseType(typeof(AiSendMessageResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> SendMessage(
        Guid tenantId,
        Guid sessionId,
        [FromBody] SendAiMessageRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new SendAiMessageCommand(tenantId, sessionId, request.Prompt, request.PreferredLocale),
            cancellationToken);

        return ToActionResult(result, Ok);
    }

    [HttpPost("sessions/{sessionId:guid}/apply")]
    [ProducesResponseType(typeof(AiApplyPlanResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> ApplyPlan(
        Guid tenantId,
        Guid sessionId,
        [FromBody] ApplyAiPlanRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new ApplyAiPlanCommand(
                tenantId,
                sessionId,
                request.Publish,
                request.SeedDemoCatalog,
                request.NewStoreName),
            cancellationToken);

        return ToActionResult(result, Ok);
    }

    [HttpPost("catalog/enrich")]
    [ProducesResponseType(typeof(EnrichProductResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> EnrichProduct(
        Guid tenantId,
        [FromBody] EnrichProductRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new EnrichProductCommand(
                tenantId,
                request.Title,
                request.CategoryName,
                request.Sku,
                request.Price,
                request.PreferredLocale,
                request.Attributes ?? []),
            cancellationToken);

        return ToActionResult(result, Ok);
    }

    [HttpPost("audit")]
    [ProducesResponseType(typeof(RunStoreAuditResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> RunStoreAudit(
        Guid tenantId,
        [FromBody] RunStoreAuditRequest? request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new RunStoreAuditCommand(tenantId, request?.PreferredLocale),
            cancellationToken);

        return ToActionResult(result, Ok);
    }

    [HttpPost("copilot/propose")]
    [ProducesResponseType(typeof(ProposeCopilotActionsResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> ProposeCopilotActions(
        Guid tenantId,
        [FromBody] ProposeCopilotActionsRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new ProposeCopilotActionsCommand(tenantId, request.Prompt, request.PreferredLocale),
            cancellationToken);

        return ToActionResult(result, Ok);
    }

    [HttpPost("copilot/execute")]
    [ProducesResponseType(typeof(ExecuteCopilotActionResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> ExecuteCopilotAction(
        Guid tenantId,
        [FromBody] ExecuteCopilotActionRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new ExecuteCopilotActionCommand(tenantId, request.ActionType, request.Payload),
            cancellationToken);

        return ToActionResult(result, Ok);
    }

    [HttpPost("insights")]
    [ProducesResponseType(typeof(StoreInsightsResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetStoreInsights(
        Guid tenantId,
        [FromBody] GetStoreInsightsRequest? request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.SendAsync(
            new GetStoreInsightsCommand(tenantId, request?.PreferredLocale),
            cancellationToken);

        return ToActionResult(result, Ok);
    }
}
