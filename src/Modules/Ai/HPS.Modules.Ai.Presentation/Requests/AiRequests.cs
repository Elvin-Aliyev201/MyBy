using System.Text.Json;
using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Presentation.Requests;

public sealed record CreateAiSessionRequest(string? Title);

public sealed record SendAiMessageRequest(
    string Prompt,
    string? PreferredLocale = null);

public sealed record ApplyAiPlanRequest(
    bool Publish = true,
    bool SeedDemoCatalog = false,
    string? NewStoreName = null);

public sealed record AskPlatformRequest(
    string Prompt,
    string? PreferredLocale = null,
    Guid? TenantId = null);

public sealed record EnrichProductRequest(
    string Title,
    string? CategoryName = null,
    string? Sku = null,
    decimal? Price = null,
    string? PreferredLocale = null,
    IReadOnlyList<EnrichAttributeSpec>? Attributes = null);

public sealed record RunStoreAuditRequest(
    string? PreferredLocale = null);

public sealed record ProposeCopilotActionsRequest(
    string Prompt,
    string? PreferredLocale = null);

public sealed record ExecuteCopilotActionRequest(
    string ActionType,
    JsonElement Payload);

public sealed record GetStoreInsightsRequest(
    string? PreferredLocale = null);
