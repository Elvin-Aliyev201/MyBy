using System.Text.Json;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Ai.Domain.Enums;

namespace HPS.Modules.Ai.Application.Contracts;

public sealed record AiEngineHealthResponse(
    string Status,
    string Provider,
    string? Model,
    int? LatencyMs = null);

public sealed record StoreContextProductBrief(
    string Title,
    decimal Price,
    int StockQuantity);

public sealed record StoreContextSnapshot(
    string TenantName,
    int ProductCount,
    int CategoryCount,
    int OrderCount,
    decimal TotalRevenue,
    int LowStockCount,
    decimal RevenueLast30Days = 0m,
    int OrdersLast30Days = 0,
    int PendingOrdersCount = 0,
    decimal AverageOrderValue = 0m,
    int ActiveCouponsCount = 0,
    int ActiveCampaignsCount = 0,
    int DraftProductsCount = 0,
    IReadOnlyList<StoreContextProductBrief>? TopProducts = null,
    IReadOnlyList<StoreContextProductBrief>? LowStockProducts = null,
    decimal ExpensesLast30Days = 0m);

public sealed record AiEnginePlanRequest(
    Guid TenantId,
    Guid SessionId,
    string Prompt,
    string Mode,
    string? CurrentConfigJson,
    string? PreferredLocale,
    IReadOnlyList<AiEngineConversationMessage> History,
    StoreContextSnapshot? StoreContext = null);

public sealed record AiEngineConversationMessage(
    string Role,
    string Content);

public sealed record AiEnginePlanResponse(
    string Status,
    string AssistantMessage,
    string? ConfigJson,
    string? CatalogBlueprintJson,
    string? DiffSummaryJson,
    string? RefusalReason,
    int? TokensUsed,
    int? LatencyMs,
    string? SuggestedStoreName = null,
    string? Intent = null);

public sealed record AiEngineRepairRequest(
    Guid TenantId,
    Guid SessionId,
    string OriginalPrompt,
    string InvalidConfigJson,
    IReadOnlyList<string> ValidationErrors,
    int AttemptNumber,
    string? PreferredLocale);

public sealed record AiEngineRepairResponse(
    string Status,
    string AssistantMessage,
    string? ConfigJson,
    string? DiffSummaryJson,
    int? TokensUsed,
    int? LatencyMs);

public sealed record AiValidationResult(
    bool IsValid,
    IReadOnlyList<string> Errors,
    string? SerializedErrorsJson);

public sealed record AiApplyRequest(
    Guid TenantId,
    string ConfigJson,
    string? CatalogBlueprintJson,
    bool Publish,
    bool SeedDemoCatalog,
    string? NewStoreName = null);

public sealed record AiApplyResult(
    Guid ConfigVersionId,
    int VersionNumber,
    bool Published,
    int CreatedCategoriesCount,
    int CreatedBrandsCount,
    int CreatedProductsCount,
    IReadOnlyList<string> Warnings,
    Guid AppliedTenantId = default,
    string? AppliedStoreSlug = null);

public sealed record AiSessionSummaryResponse(
    Guid Id,
    Guid TenantId,
    string Title,
    AiSessionStatus Status,
    bool HasReadyPlan,
    Guid? AppliedConfigVersionId,
    int MessageCount,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);

public sealed record AiMessageResponse(
    Guid Id,
    Guid SessionId,
    AiMessageRole Role,
    string Content,
    AiExecutionStatus? Status,
    string? ValidationErrorsJson,
    int? TokensUsed,
    int? LatencyMs,
    DateTime CreatedAtUtc);

public sealed record AiRunResponse(
    Guid Id,
    Guid SessionId,
    Guid TenantId,
    AiExecutionMode Mode,
    AiExecutionStatus Status,
    int RepairAttempts,
    Guid? AppliedConfigVersionId,
    int CreatedCategoriesCount,
    int CreatedBrandsCount,
    int CreatedProductsCount,
    DateTime CreatedAtUtc);

public sealed record AiSessionDetailResponse(
    Guid Id,
    Guid TenantId,
    string Title,
    AiSessionStatus Status,
    string? LatestPlanJson,
    string? LatestCatalogBlueprintJson,
    string? LatestDiffSummaryJson,
    Guid? AppliedConfigVersionId,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc,
    IReadOnlyList<AiMessageResponse> Messages,
    IReadOnlyList<AiRunResponse> Runs);

public sealed record AiSendMessageResponse(
    Guid SessionId,
    AiExecutionMode Mode,
    AiExecutionStatus Status,
    int RepairAttempts,
    AiMessageResponse UserMessage,
    AiMessageResponse AssistantMessage,
    string? LatestPlanJson,
    string? LatestCatalogBlueprintJson,
    string? LatestDiffSummaryJson,
    AiApplyPlanResponse? AutoApplied = null);

public sealed record AiApplyPlanResponse(
    Guid SessionId,
    Guid ConfigVersionId,
    int VersionNumber,
    bool Published,
    int CreatedCategoriesCount,
    int CreatedBrandsCount,
    int CreatedProductsCount,
    IReadOnlyList<string> Warnings,
    Guid AppliedTenantId = default,
    string? AppliedStoreSlug = null);

public sealed record AiAskPlatformResponse(
    string Status,
    string AssistantMessage,
    int? TokensUsed,
    int? LatencyMs);

public sealed record GetAiEngineHealthQuery() : IQuery<AiEngineHealthResponse>;

public sealed record AskPlatformQuestionCommand(
    string Prompt,
    string? PreferredLocale,
    Guid? TenantId = null) : ICommand<AiAskPlatformResponse>;

public sealed record CreateAiSessionCommand(
    Guid TenantId,
    string? Title) : ICommand<AiSessionSummaryResponse>;

public sealed record GetAiSessionsQuery(Guid TenantId) : IQuery<IReadOnlyList<AiSessionSummaryResponse>>;

public sealed record GetAiSessionDetailQuery(
    Guid TenantId,
    Guid SessionId) : IQuery<AiSessionDetailResponse>;

public sealed record SendAiMessageCommand(
    Guid TenantId,
    Guid SessionId,
    string Prompt,
    string? PreferredLocale) : ICommand<AiSendMessageResponse>;

public sealed record ApplyAiPlanCommand(
    Guid TenantId,
    Guid SessionId,
    bool Publish,
    bool SeedDemoCatalog,
    string? NewStoreName = null) : ICommand<AiApplyPlanResponse>;

public sealed record EnrichAttributeSpec(
    string Key,
    string Label,
    string DataType,
    IReadOnlyList<string> Options,
    decimal? MinValue,
    decimal? MaxValue);

public sealed record EnrichProductCommand(
    Guid TenantId,
    string Title,
    string? CategoryName,
    string? Sku,
    decimal? Price,
    string? PreferredLocale,
    IReadOnlyList<EnrichAttributeSpec> Attributes) : ICommand<EnrichProductResponse>;

public sealed record EnrichProductResponse(
    string Description,
    string SeoSlug,
    IReadOnlyList<string> Highlights,
    IReadOnlyDictionary<string, object?> SuggestedAttributes,
    int? TokensUsed,
    int? LatencyMs);

public sealed record StoreAuditFindingDto(
    string Id,
    string Severity,
    string Category,
    string Title,
    string WhyItMatters,
    string FixPrompt);

public sealed record RunStoreAuditCommand(
    Guid TenantId,
    string? PreferredLocale) : ICommand<RunStoreAuditResponse>;

public sealed record RunStoreAuditResponse(
    int Score,
    string Summary,
    IReadOnlyList<StoreAuditFindingDto> Findings,
    int? TokensUsed,
    int? LatencyMs);

public sealed record AiEngineEnrichProductRequest(
    Guid TenantId,
    string Title,
    string? CategoryName,
    string? Sku,
    decimal? Price,
    string? PreferredLocale,
    IReadOnlyList<EnrichAttributeSpec> Attributes);

public sealed record AiEngineEnrichProductResponse(
    string Description,
    string SeoSlug,
    IReadOnlyList<string> Highlights,
    IReadOnlyDictionary<string, object?> SuggestedAttributes,
    int? TokensUsed,
    int? LatencyMs);

public sealed record AiEngineAuditStoreRequest(
    Guid TenantId,
    string? CurrentConfigJson,
    StoreContextSnapshot? StoreContext,
    string? PreferredLocale);

public sealed record AiEngineAuditStoreResponse(
    int Score,
    string Summary,
    IReadOnlyList<StoreAuditFindingDto> Findings,
    int? TokensUsed,
    int? LatencyMs);

public sealed record AiEngineAskStreamRequest(
    string Prompt,
    string? PreferredLocale,
    StoreContextSnapshot? StoreContext);

public sealed record CopilotActionProposalDto(
    string Id,
    string ActionType,
    string Title,
    string Summary,
    string RiskLevel,
    JsonElement Payload);

public sealed record AiEngineCopilotProposeRequest(
    Guid TenantId,
    string? StoreName,
    string Prompt,
    string? PreferredLocale,
    StoreContextSnapshot? StoreContext);

public sealed record AiEngineCopilotProposeResponse(
    string Status,
    string Language,
    string AssistantReply,
    IReadOnlyList<CopilotActionProposalDto> Actions,
    int? TokensUsed,
    int? LatencyMs);

public sealed record ProposeCopilotActionsCommand(
    Guid TenantId,
    string Prompt,
    string? PreferredLocale) : ICommand<ProposeCopilotActionsResponse>;

public sealed record ProposeCopilotActionsResponse(
    string Status,
    string Language,
    string AssistantReply,
    IReadOnlyList<CopilotActionProposalDto> Actions,
    int? TokensUsed,
    int? LatencyMs);

public sealed record ExecuteCopilotActionCommand(
    Guid TenantId,
    string ActionType,
    JsonElement Payload) : ICommand<ExecuteCopilotActionResponse>;

public sealed record ExecuteCopilotActionResponse(
    bool Success,
    string ActionType,
    string? CreatedEntityId,
    string Message);

public sealed record StoreInsightItemDto(
    string Id,
    string Severity,
    string Category,
    string Title,
    string Detail,
    string SuggestedCopilotPrompt);

public sealed record AiEngineInsightsRequest(
    StoreContextSnapshot? StoreContext,
    string? PreferredLocale);

public sealed record AiEngineInsightsResponse(
    int HealthScore,
    string Headline,
    IReadOnlyList<StoreInsightItemDto> Insights,
    int? TokensUsed,
    int? LatencyMs);

public sealed record GetStoreInsightsCommand(
    Guid TenantId,
    string? PreferredLocale) : ICommand<StoreInsightsResponse>;

public sealed record StoreInsightsResponse(
    int HealthScore,
    string Headline,
    IReadOnlyList<StoreInsightItemDto> Insights,
    int? TokensUsed,
    int? LatencyMs);
