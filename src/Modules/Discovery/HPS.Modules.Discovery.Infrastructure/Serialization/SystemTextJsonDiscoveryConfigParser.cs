using System.Text.Json;
using System.Text.Json.Serialization;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Discovery.Application.Abstractions;
using HPS.Modules.Discovery.Domain.Models;

namespace HPS.Modules.Discovery.Infrastructure.Serialization;

public sealed class SystemTextJsonDiscoveryConfigParser : IDiscoveryConfigParser
{
    private static readonly Error InvalidStoreConfigError = Error.Failure(
        "Discovery.InvalidStoreConfig",
        "The published store configuration JSON could not be parsed.");

    private static readonly JsonSerializerOptions SerializerOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public Result<DiscoveryStoreConfig> Parse(string configJson)
    {
        if (string.IsNullOrWhiteSpace(configJson))
        {
            return InvalidStoreConfigError;
        }

        try
        {
            var config = JsonSerializer.Deserialize<DiscoveryStoreConfig>(configJson, SerializerOptions);
            if (!IsStructurallyValid(config))
            {
                return InvalidStoreConfigError;
            }

            return config!;
        }
        catch (JsonException)
        {
            return InvalidStoreConfigError;
        }
        catch (NotSupportedException)
        {
            return InvalidStoreConfigError;
        }
    }

    private static bool IsStructurallyValid(DiscoveryStoreConfig? config) =>
        config is not null &&
        config.SchemaVersion is not null &&
        config.Modules is not null &&
        config.Attributes is not null &&
        config.Filters is not null &&
        config.Search is not null &&
        config.Layout is not null &&
        config.Layout.ActiveSlots is not null;
}
