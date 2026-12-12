using System.Text.Json;
using System.Text.Json.Serialization;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Errors;
using HPS.Modules.Configuration.Domain.Models;

namespace HPS.Modules.Configuration.Application.Serialization;

public sealed class SystemTextJsonStoreConfigSerializer : IStoreConfigSerializer
{
    private static readonly JsonSerializerOptions SerializerOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        WriteIndented = false,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public Result<StoreConfigDocument> Deserialize(string configJson)
    {
        if (string.IsNullOrWhiteSpace(configJson))
        {
            return ConfigurationErrors.InvalidConfigJson;
        }

        try
        {
            var document = JsonSerializer.Deserialize<StoreConfigDocument>(configJson, SerializerOptions);
            if (!IsStructurallyValid(document))
            {
                return ConfigurationErrors.InvalidConfigJson;
            }

            return document!;
        }
        catch (JsonException)
        {
            return ConfigurationErrors.InvalidConfigJson;
        }
        catch (NotSupportedException)
        {
            return ConfigurationErrors.InvalidConfigJson;
        }
    }

    public string Serialize(StoreConfigDocument document)
    {
        ArgumentNullException.ThrowIfNull(document);
        return JsonSerializer.Serialize(document, SerializerOptions);
    }

    public string SerializeErrors(IReadOnlyList<Error> errors)
    {
        ArgumentNullException.ThrowIfNull(errors);
        return JsonSerializer.Serialize(errors, SerializerOptions);
    }

    private static bool IsStructurallyValid(StoreConfigDocument? document)
    {
        return document is not null
            && document.SchemaVersion is not null
            && document.Modules is not null
            && document.Attributes is not null
            && document.Filters is not null
            && document.Search is not null
            && document.Layout is not null
            && document.Layout.ActiveSlots is not null;
    }
}
