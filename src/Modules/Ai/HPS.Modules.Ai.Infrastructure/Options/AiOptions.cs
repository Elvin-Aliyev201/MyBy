namespace HPS.Modules.Ai.Infrastructure.Options;

public sealed class AiOptions
{
    public const string SectionName = "Ai";
    private const string DefaultBaseUrl = "http://127.0.0.1:4567";

    public string? EngineBaseUrl { get; set; }
    public string RubyBaseUrl { get; set; } = DefaultBaseUrl;
    public string InternalSecret { get; set; } = string.Empty;
    public int TimeoutSeconds { get; set; } = 90;
    public int MaxRepairAttempts { get; set; } = 2;

    public string ResolveBaseUrl()
    {
        if (!string.IsNullOrWhiteSpace(EngineBaseUrl))
        {
            return EngineBaseUrl.TrimEnd('/');
        }

        if (!string.IsNullOrWhiteSpace(RubyBaseUrl))
        {
            return RubyBaseUrl.TrimEnd('/');
        }

        return DefaultBaseUrl;
    }
}
