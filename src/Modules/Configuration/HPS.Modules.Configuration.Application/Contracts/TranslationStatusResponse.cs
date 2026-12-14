namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record TranslationStatusResponse(
    string Provider,
    bool Configured,
    IReadOnlyList<string> SupportedLanguages);
