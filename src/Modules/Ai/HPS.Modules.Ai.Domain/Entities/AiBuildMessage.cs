using HPS.BuildingBlocks.Domain.Primitives;
using HPS.Modules.Ai.Domain.Enums;

namespace HPS.Modules.Ai.Domain.Entities;

public sealed class AiBuildMessage : Entity
{
    private AiBuildMessage()
    {
    }

    private AiBuildMessage(
        Guid id,
        Guid sessionId,
        AiMessageRole role,
        string content,
        AiExecutionStatus? status,
        string? validationErrorsJson,
        int? tokensUsed,
        int? latencyMs,
        DateTime createdAtUtc)
        : base(id)
    {
        SessionId = sessionId;
        Role = role;
        Content = content;
        Status = status;
        ValidationErrorsJson = validationErrorsJson;
        TokensUsed = tokensUsed;
        LatencyMs = latencyMs;
        CreatedAtUtc = createdAtUtc;
    }

    public Guid SessionId { get; private set; }
    public AiMessageRole Role { get; private set; }
    public string Content { get; private set; } = string.Empty;
    public AiExecutionStatus? Status { get; private set; }
    public string? ValidationErrorsJson { get; private set; }
    public int? TokensUsed { get; private set; }
    public int? LatencyMs { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }

    internal static AiBuildMessage Create(
        Guid sessionId,
        AiMessageRole role,
        string content,
        AiExecutionStatus? status,
        string? validationErrorsJson,
        int? tokensUsed,
        int? latencyMs,
        DateTime createdAtUtc)
    {
        return new AiBuildMessage(
            Guid.NewGuid(),
            sessionId,
            role,
            content,
            status,
            validationErrorsJson,
            tokensUsed,
            latencyMs,
            createdAtUtc);
    }
}
