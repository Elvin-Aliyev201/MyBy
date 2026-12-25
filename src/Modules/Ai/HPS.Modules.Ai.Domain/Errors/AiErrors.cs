using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Ai.Domain.Errors;

public static class AiErrors
{
    public static readonly Error SessionNotFound = Error.NotFound(
        "Ai.SessionNotFound",
        "The requested AI build session was not found.");

    public static readonly Error PlanNotReady = Error.Validation(
        "Ai.PlanNotReady",
        "No validated store configuration plan is ready to apply for this session.");

    public static readonly Error EngineUnavailable = Error.Failure(
        "Ai.EngineUnavailable",
        "The AI engine service is currently unavailable.");

    public static readonly Error EngineInvalidResponse = Error.Failure(
        "Ai.EngineInvalidResponse",
        "The AI engine returned an invalid or unexpected response.");

    public static readonly Error ValidationFailedAfterRepair = Error.Validation(
        "Ai.ValidationFailedAfterRepair",
        "The generated store configuration failed validation after automatic repair attempts.");

    public static readonly Error Disabled = Error.Forbidden(
        "Ai.Disabled",
        "AI features are currently disabled by the platform administrator.");

    public static readonly Error DailyQuotaExceeded = Error.Conflict(
        "Ai.DailyQuotaExceeded",
        "The daily AI request quota for this store has been exceeded.");

    public static readonly Error RateLimited = Error.Failure(
        "Ai.RateLimited",
        "The AI service is temporarily rate-limited. Please try again in a moment.");

    public static readonly Error Overloaded = Error.Failure(
        "Ai.Overloaded",
        "The AI service is temporarily overloaded. Please try again shortly.");
}
