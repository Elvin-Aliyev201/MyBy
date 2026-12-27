namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record ConfigDiffEntry(
    string Section,
    string Path,
    string ChangeType,
    string? OldValue,
    string? NewValue);

public sealed record ConfigVersionDiffResponse(
    Guid FromVersionId,
    int FromVersionNumber,
    Guid ToVersionId,
    int ToVersionNumber,
    IReadOnlyList<ConfigDiffEntry> Changes);
