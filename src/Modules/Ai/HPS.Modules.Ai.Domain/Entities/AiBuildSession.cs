using HPS.BuildingBlocks.Domain.Primitives;
using HPS.Modules.Ai.Domain.Enums;

namespace HPS.Modules.Ai.Domain.Entities;

public sealed class AiBuildSession : AggregateRoot, IAuditableEntity
{
    private readonly List<AiBuildMessage> _messages = [];
    private readonly List<AiExecutionRun> _runs = [];

    private AiBuildSession()
    {
    }

    private AiBuildSession(
        Guid id,
        Guid tenantId,
        Guid createdByUserId,
        string title)
        : base(id)
    {
        TenantId = tenantId;
        CreatedByUserId = createdByUserId;
        Title = title;
        Status = AiSessionStatus.Active;
    }

    public Guid TenantId { get; private set; }
    public Guid CreatedByUserId { get; private set; }
    public string Title { get; private set; } = string.Empty;
    public AiSessionStatus Status { get; private set; }
    public string? LatestPlanJson { get; private set; }
    public string? LatestCatalogBlueprintJson { get; private set; }
    public string? LatestDiffSummaryJson { get; private set; }
    public Guid? AppliedConfigVersionId { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public IReadOnlyCollection<AiBuildMessage> Messages => _messages.AsReadOnly();
    public IReadOnlyCollection<AiExecutionRun> Runs => _runs.AsReadOnly();

    public static AiBuildSession Create(Guid tenantId, Guid createdByUserId, string? title)
    {
        var normalizedTitle = string.IsNullOrWhiteSpace(title)
            ? "New Store Build"
            : title.Trim();

        if (normalizedTitle.Length > 200)
        {
            normalizedTitle = normalizedTitle[..200];
        }

        return new AiBuildSession(Guid.NewGuid(), tenantId, createdByUserId, normalizedTitle);
    }

    public AiBuildMessage AddMessage(
        AiMessageRole role,
        string content,
        AiExecutionStatus? status = null,
        string? validationErrorsJson = null,
        int? tokensUsed = null,
        int? latencyMs = null,
        DateTime? createdAtUtc = null)
    {
        var message = AiBuildMessage.Create(
            Id,
            role,
            content,
            status,
            validationErrorsJson,
            tokensUsed,
            latencyMs,
            createdAtUtc ?? DateTime.UtcNow);

        _messages.Add(message);
        return message;
    }

    public AiExecutionRun AddRun(
        AiExecutionMode mode,
        AiExecutionStatus status,
        int repairAttempts,
        Guid? appliedConfigVersionId = null,
        int createdCategoriesCount = 0,
        int createdBrandsCount = 0,
        int createdProductsCount = 0,
        DateTime? createdAtUtc = null)
    {
        var run = AiExecutionRun.Create(
            Id,
            TenantId,
            mode,
            status,
            repairAttempts,
            appliedConfigVersionId,
            createdCategoriesCount,
            createdBrandsCount,
            createdProductsCount,
            createdAtUtc ?? DateTime.UtcNow);

        _runs.Add(run);
        return run;
    }

    public void UpdateLatestPlan(
        string planJson,
        string? catalogBlueprintJson,
        string? diffSummaryJson)
    {
        LatestPlanJson = planJson;
        LatestCatalogBlueprintJson = catalogBlueprintJson;
        LatestDiffSummaryJson = diffSummaryJson;
        Status = AiSessionStatus.Active;
    }

    public void MarkApplied(Guid configVersionId)
    {
        AppliedConfigVersionId = configVersionId;
        Status = AiSessionStatus.Applied;
    }

    public void Archive()
    {
        Status = AiSessionStatus.Archived;
    }

    public void Rename(string title)
    {
        if (!string.IsNullOrWhiteSpace(title))
        {
            var trimmed = title.Trim();
            Title = trimmed.Length > 200 ? trimmed[..200] : trimmed;
        }
    }
}
