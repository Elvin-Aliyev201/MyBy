namespace HPS.Modules.Configuration.Domain.Models;

public sealed record SupportFaqItemConfig
{
    public string Id { get; init; } = string.Empty;
    public string Question { get; init; } = string.Empty;
    public string Answer { get; init; } = string.Empty;
}

public sealed record SupportConfig
{
    public string? WhatsAppPhone { get; init; }
    public string? SupportPhone { get; init; }
    public string? SupportEmail { get; init; }
    public string? WorkingHours { get; init; }
    public IReadOnlyList<SupportFaqItemConfig>? Faqs { get; init; }
}
