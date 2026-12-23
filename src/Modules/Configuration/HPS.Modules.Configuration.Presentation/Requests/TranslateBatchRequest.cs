namespace HPS.Modules.Configuration.Presentation.Requests;

public sealed record TranslateBatchRequest(
    IReadOnlyList<string> Texts,
    string TargetLanguage);
