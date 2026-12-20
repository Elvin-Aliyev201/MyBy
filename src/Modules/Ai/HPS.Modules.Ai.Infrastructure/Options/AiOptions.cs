namespace HPS.Modules.Ai.Infrastructure.Options;

public sealed class AiOptions
{
    public const string SectionName = "Ai";

    public string RubyBaseUrl { get; set; } = "http://localhost:4567";
    public string InternalSecret { get; set; } = string.Empty;
    public int TimeoutSeconds { get; set; } = 90;
    public int MaxRepairAttempts { get; set; } = 2;
}
