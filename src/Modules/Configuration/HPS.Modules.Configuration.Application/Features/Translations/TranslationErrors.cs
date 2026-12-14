using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Configuration.Application.Features.Translations;

public static class TranslationErrors
{
    public static Error NotConfigured(string detail = "No translation provider is configured.") =>
        Error.Failure("Translation.NotConfigured", detail);

    public static Error GoogleCloudRequestFailed(int statusCode) =>
        Error.Failure(
            "Translation.GoogleCloudRequestFailed",
            $"Google Cloud Translation failed with status code {statusCode}.");

    public static Error GoogleCloudInvalidResponse() =>
        Error.Failure(
            "Translation.GoogleCloudInvalidResponse",
            "Google Cloud Translation returned an invalid response payload.");

    public static Error GoogleCloudUnavailable() =>
        Error.Failure(
            "Translation.GoogleCloudUnavailable",
            "Google Cloud Translation request could not be completed.");

    public static Error GeminiRequestFailed(int statusCode) =>
        Error.Failure(
            "Translation.GeminiRequestFailed",
            $"Gemini translation failed with status code {statusCode}.");

    public static Error GeminiInvalidResponse(string detail) =>
        Error.Failure("Translation.GeminiInvalidResponse", detail);

    public static Error GeminiUnavailable() =>
        Error.Failure(
            "Translation.GeminiUnavailable",
            "Gemini translation request could not be completed.");
}
