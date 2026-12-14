namespace HPS.Modules.Configuration.Infrastructure.Options;

public sealed class TranslationOptions
{
    public const string SectionName = "Translation";
    public const string DefaultModel = "gemini-3.5-flash-lite";

    public string Provider { get; set; } = "Auto";
    public string? GoogleCloudApiKey { get; set; }
    public string? GeminiApiKey { get; set; }
    public string GeminiModel { get; set; } = DefaultModel;
}
