using System.Text.Json;
using System.Text.Json.Serialization;

namespace HPS.Modules.Catalog.Application.Features.Common;

internal static class CatalogJsonHelper
{
    private static readonly JsonSerializerOptions SerializerOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        WriteIndented = false,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public static string Serialize<T>(T value)
    {
        return JsonSerializer.Serialize(value, SerializerOptions);
    }

    public static T? Deserialize<T>(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return default;
        }

        try
        {
            return JsonSerializer.Deserialize<T>(json, SerializerOptions);
        }
        catch (JsonException)
        {
            return default;
        }
    }

    public static string? SerializeImageUrls(IReadOnlyList<string>? imageUrls)
    {
        if (imageUrls is null || imageUrls.Count == 0)
        {
            return null;
        }

        var cleaned = imageUrls
            .Where(url => !string.IsNullOrWhiteSpace(url))
            .Select(url => url.Trim())
            .ToArray();

        return cleaned.Length == 0 ? null : Serialize(cleaned);
    }

    public static string? SerializeCategoryScope(IReadOnlyList<string>? categoryScope)
    {
        if (categoryScope is null || categoryScope.Count == 0)
        {
            return null;
        }

        var normalized = categoryScope
            .Where(slug => !string.IsNullOrWhiteSpace(slug))
            .Select(slug => slug.Trim().ToLowerInvariant())
            .Distinct(StringComparer.Ordinal)
            .ToArray();

        return normalized.Length == 0 ? null : Serialize(normalized);
    }

    public static string SerializeVariantOptions(IReadOnlyDictionary<string, string>? options)
    {
        if (options is null || options.Count == 0)
        {
            return "{}";
        }

        var cleaned = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var pair in options)
        {
            var key = pair.Key?.Trim();
            if (string.IsNullOrWhiteSpace(key))
            {
                continue;
            }

            cleaned[key] = pair.Value?.Trim() ?? string.Empty;
        }

        return cleaned.Count == 0 ? "{}" : Serialize(cleaned);
    }

    public static IReadOnlyDictionary<string, string> DeserializeVariantOptions(string? json)
    {
        return Deserialize<Dictionary<string, string>>(json) ?? new Dictionary<string, string>();
    }
}
