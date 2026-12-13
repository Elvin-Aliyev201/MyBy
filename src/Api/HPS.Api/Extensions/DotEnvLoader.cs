namespace HPS.Api.Extensions;

public static class DotEnvLoader
{
    private const string EnvFileName = ".env";
    private const string ExportPrefix = "export ";
    private const int MaxParentDepth = 5;

    public static void Load()
    {
        var envFilePath = FindEnvFile();
        if (envFilePath is null)
        {
            return;
        }

        foreach (var rawLine in File.ReadAllLines(envFilePath))
        {
            var line = rawLine.Trim();
            if (line.Length == 0 || line.StartsWith('#'))
            {
                continue;
            }

            if (line.StartsWith(ExportPrefix, StringComparison.Ordinal))
            {
                line = line[ExportPrefix.Length..].TrimStart();
            }

            var separatorIndex = line.IndexOf('=');
            if (separatorIndex <= 0)
            {
                continue;
            }

            var key = line[..separatorIndex].Trim();
            if (key.Length == 0)
            {
                continue;
            }

            var value = StripMatchingQuotes(line[(separatorIndex + 1)..].Trim());
            if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable(key)))
            {
                Environment.SetEnvironmentVariable(key, value);
            }
        }
    }

    private static string? FindEnvFile()
    {
        return FindInParents(Directory.GetCurrentDirectory())
            ?? FindInParents(AppContext.BaseDirectory);
    }

    private static string? FindInParents(string? startDirectory)
    {
        if (string.IsNullOrWhiteSpace(startDirectory))
        {
            return null;
        }

        var directory = new DirectoryInfo(startDirectory);
        for (var depth = 0; depth <= MaxParentDepth && directory is not null; depth++)
        {
            var candidate = Path.Combine(directory.FullName, EnvFileName);
            if (File.Exists(candidate))
            {
                return candidate;
            }

            directory = directory.Parent;
        }

        return null;
    }

    private static string StripMatchingQuotes(string value)
    {
        if (value.Length >= 2
            && ((value[0] == '"' && value[^1] == '"')
                || (value[0] == '\'' && value[^1] == '\'')))
        {
            return value[1..^1];
        }

        return value;
    }
}
