using System.Text.Json;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Configs.Queries.DiffConfigVersions;

public sealed class DiffConfigVersionsQueryHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    IStoreConfigVersionRepository storeConfigVersionRepository,
    ICurrentUserContext currentUserContext)
    : IQueryHandler<DiffConfigVersionsQuery, ConfigVersionDiffResponse>
{
    private const int MaxDiffEntries = 300;
    private const int MaxFormattedValueLength = 500;
    private const string RootSection = "root";
    private const string RootPath = "$";
    private const string ChangeAdded = "Added";
    private const string ChangeRemoved = "Removed";
    private const string ChangeModified = "Modified";

    public async Task<Result<ConfigVersionDiffResponse>> HandleAsync(
        DiffConfigVersionsQuery query,
        CancellationToken cancellationToken)
    {
        var tenantResult = await TenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantRepository,
            tenantAccessService,
            currentUserContext,
            query.TenantId,
            TenantPermissions.StudioRead,
            trackChanges: false,
            cancellationToken);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var fromVersion = await storeConfigVersionRepository.GetByTenantAndVersionIdAsNoTrackingAsync(
            query.TenantId,
            query.FromVersionId,
            cancellationToken);
        if (fromVersion is null)
        {
            return ConfigurationErrors.ConfigVersionNotFound;
        }

        var toVersion = await storeConfigVersionRepository.GetByTenantAndVersionIdAsNoTrackingAsync(
            query.TenantId,
            query.ToVersionId,
            cancellationToken);
        if (toVersion is null)
        {
            return ConfigurationErrors.ConfigVersionNotFound;
        }

        JsonDocument fromDocument;
        JsonDocument toDocument;
        try
        {
            fromDocument = JsonDocument.Parse(fromVersion.ConfigJson);
        }
        catch (JsonException)
        {
            return ConfigurationErrors.InvalidConfigJson;
        }

        try
        {
            toDocument = JsonDocument.Parse(toVersion.ConfigJson);
        }
        catch (JsonException)
        {
            fromDocument.Dispose();
            return ConfigurationErrors.InvalidConfigJson;
        }

        using (fromDocument)
        using (toDocument)
        {
            var changes = new List<ConfigDiffEntry>();
            CompareElements(
                fromDocument.RootElement,
                toDocument.RootElement,
                RootSection,
                RootPath,
                isRoot: true,
                changes);

            return new ConfigVersionDiffResponse(
                fromVersion.Id,
                fromVersion.VersionNumber,
                toVersion.Id,
                toVersion.VersionNumber,
                changes);
        }
    }

    private static void CompareElements(
        JsonElement fromElement,
        JsonElement toElement,
        string section,
        string path,
        bool isRoot,
        List<ConfigDiffEntry> changes)
    {
        if (changes.Count >= MaxDiffEntries)
        {
            return;
        }

        if (fromElement.ValueKind != toElement.ValueKind)
        {
            changes.Add(new ConfigDiffEntry(
                section,
                path,
                ChangeModified,
                FormatValue(fromElement),
                FormatValue(toElement)));
            return;
        }

        switch (fromElement.ValueKind)
        {
            case JsonValueKind.Object:
                CompareObjects(fromElement, toElement, section, path, isRoot, changes);
                break;

            case JsonValueKind.Array:
                CompareArrays(fromElement, toElement, section, path, changes);
                break;

            case JsonValueKind.String:
                if (!string.Equals(fromElement.GetString(), toElement.GetString(), StringComparison.Ordinal))
                {
                    changes.Add(new ConfigDiffEntry(
                        section,
                        path,
                        ChangeModified,
                        FormatValue(fromElement),
                        FormatValue(toElement)));
                }

                break;

            default:
                if (!string.Equals(fromElement.GetRawText(), toElement.GetRawText(), StringComparison.Ordinal))
                {
                    changes.Add(new ConfigDiffEntry(
                        section,
                        path,
                        ChangeModified,
                        FormatValue(fromElement),
                        FormatValue(toElement)));
                }

                break;
        }
    }

    private static void CompareObjects(
        JsonElement fromObject,
        JsonElement toObject,
        string section,
        string path,
        bool isRoot,
        List<ConfigDiffEntry> changes)
    {
        var fromProperties = new Dictionary<string, JsonElement>(StringComparer.Ordinal);
        foreach (var property in fromObject.EnumerateObject())
        {
            fromProperties[property.Name] = property.Value;
        }

        var toProperties = new Dictionary<string, JsonElement>(StringComparer.Ordinal);
        foreach (var property in toObject.EnumerateObject())
        {
            toProperties[property.Name] = property.Value;
        }

        var allKeys = fromProperties.Keys
            .Union(toProperties.Keys, StringComparer.Ordinal)
            .OrderBy(k => k, StringComparer.Ordinal);

        foreach (var key in allKeys)
        {
            if (changes.Count >= MaxDiffEntries)
            {
                return;
            }

            var childSection = isRoot ? key : section;
            var childPath = isRoot ? key : $"{path}.{key}";

            var inFrom = fromProperties.TryGetValue(key, out var fromChild);
            var inTo = toProperties.TryGetValue(key, out var toChild);

            if (inFrom && !inTo)
            {
                changes.Add(new ConfigDiffEntry(
                    childSection,
                    childPath,
                    ChangeRemoved,
                    FormatValue(fromChild),
                    null));
            }
            else if (!inFrom && inTo)
            {
                changes.Add(new ConfigDiffEntry(
                    childSection,
                    childPath,
                    ChangeAdded,
                    null,
                    FormatValue(toChild)));
            }
            else
            {
                CompareElements(fromChild, toChild, childSection, childPath, isRoot: false, changes);
            }
        }
    }

    private static void CompareArrays(
        JsonElement fromArray,
        JsonElement toArray,
        string section,
        string path,
        List<ConfigDiffEntry> changes)
    {
        var fromLength = fromArray.GetArrayLength();
        var toLength = toArray.GetArrayLength();
        var maxLength = Math.Max(fromLength, toLength);

        for (var i = 0; i < maxLength; i++)
        {
            if (changes.Count >= MaxDiffEntries)
            {
                return;
            }

            var itemPath = $"{path}[{i}]";
            if (i < fromLength && i >= toLength)
            {
                changes.Add(new ConfigDiffEntry(
                    section,
                    itemPath,
                    ChangeRemoved,
                    FormatValue(fromArray[i]),
                    null));
            }
            else if (i >= fromLength && i < toLength)
            {
                changes.Add(new ConfigDiffEntry(
                    section,
                    itemPath,
                    ChangeAdded,
                    null,
                    FormatValue(toArray[i])));
            }
            else
            {
                CompareElements(fromArray[i], toArray[i], section, itemPath, isRoot: false, changes);
            }
        }
    }

    private static string? FormatValue(JsonElement element)
    {
        var value = element.ValueKind switch
        {
            JsonValueKind.String => element.GetString(),
            JsonValueKind.Null => "null",
            _ => element.GetRawText()
        };

        if (value is null)
        {
            return null;
        }

        return value.Length <= MaxFormattedValueLength
            ? value
            : $"{value[..MaxFormattedValueLength]}...";
    }
}
