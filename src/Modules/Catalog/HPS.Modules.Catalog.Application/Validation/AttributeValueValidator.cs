using System.Text.Json;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Enums;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Validation;

public sealed class AttributeValueValidator : IAttributeValueValidator
{
    public Result<IReadOnlyList<ProductAttributeValue>> ValidateAndBuild(
        Guid tenantId,
        Guid productId,
        string categorySlug,
        IReadOnlyList<ProductAttributeDefinition> definitions,
        IReadOnlyList<ProductAttributeInput> inputs)
    {
        var normalizedCategorySlug = categorySlug.Trim().ToLowerInvariant();
        var definitionsByKey = definitions.ToDictionary(
            d => d.Key.Trim().ToLowerInvariant(),
            StringComparer.Ordinal);

        var errors = new List<Error>();
        var builtValues = new List<ProductAttributeValue>();
        var seenKeys = new HashSet<string>(StringComparer.Ordinal);

        foreach (var input in inputs)
        {
            if (string.IsNullOrWhiteSpace(input.Key))
            {
                errors.Add(CatalogErrors.UnknownAttributeKey(string.Empty));
                continue;
            }

            var normalizedKey = input.Key.Trim().ToLowerInvariant();
            if (!seenKeys.Add(normalizedKey))
            {
                errors.Add(CatalogErrors.InvalidAttributeValue(input.Key.Trim(), "Duplicate attribute key provided."));
                continue;
            }

            if (!definitionsByKey.TryGetValue(normalizedKey, out var definition))
            {
                errors.Add(CatalogErrors.UnknownAttributeKey(input.Key.Trim()));
                continue;
            }

            if (!AppliesToCategory(definition, normalizedCategorySlug))
            {
                errors.Add(CatalogErrors.InvalidAttributeValue(
                    definition.Key,
                    $"Attribute is not applicable to category '{normalizedCategorySlug}'."));
                continue;
            }

            var buildResult = BuildValue(tenantId, productId, definition, input.Value);
            if (buildResult.IsFailure)
            {
                errors.Add(buildResult.Error);
                continue;
            }

            builtValues.Add(buildResult.Value);
        }

        foreach (var definition in definitions)
        {
            if (!definition.IsRequired || !AppliesToCategory(definition, normalizedCategorySlug))
            {
                continue;
            }

            var normalizedDefKey = definition.Key.Trim().ToLowerInvariant();
            if (!seenKeys.Contains(normalizedDefKey))
            {
                errors.Add(CatalogErrors.RequiredAttributeMissing(definition.Key));
            }
        }

        return errors.Count > 0
            ? Result.Failure<IReadOnlyList<ProductAttributeValue>>(errors)
            : Result.Success<IReadOnlyList<ProductAttributeValue>>(builtValues);
    }

    private static bool AppliesToCategory(ProductAttributeDefinition definition, string normalizedCategorySlug)
    {
        if (string.IsNullOrWhiteSpace(definition.CategoryScopeJson))
        {
            return true;
        }

        var scope = CatalogJsonHelper.Deserialize<IReadOnlyList<string>>(definition.CategoryScopeJson);
        if (scope is null || scope.Count == 0)
        {
            return true;
        }

        return scope.Any(s => string.Equals(s?.Trim(), normalizedCategorySlug, StringComparison.OrdinalIgnoreCase));
    }

    private static Result<ProductAttributeValue> BuildValue(
        Guid tenantId,
        Guid productId,
        ProductAttributeDefinition definition,
        JsonElement value)
    {
        return definition.DataType switch
        {
            CatalogAttributeDataType.Text => BuildTextValue(tenantId, productId, definition, value),
            CatalogAttributeDataType.Select => BuildSelectValue(tenantId, productId, definition, value),
            CatalogAttributeDataType.MultiSelect => BuildMultiSelectValue(tenantId, productId, definition, value),
            CatalogAttributeDataType.Range => BuildRangeValue(tenantId, productId, definition, value),
            CatalogAttributeDataType.Boolean => BuildBooleanValue(tenantId, productId, definition, value),
            _ => CatalogErrors.InvalidAttributeValue(definition.Key, "Unsupported attribute data type.")
        };
    }

    private static Result<ProductAttributeValue> BuildTextValue(
        Guid tenantId,
        Guid productId,
        ProductAttributeDefinition definition,
        JsonElement value)
    {
        if (value.ValueKind != JsonValueKind.String)
        {
            return CatalogErrors.InvalidAttributeValue(definition.Key, "Expected a string value.");
        }

        var text = value.GetString();
        if (string.IsNullOrWhiteSpace(text))
        {
            return CatalogErrors.InvalidAttributeValue(definition.Key, "Text value cannot be empty.");
        }

        return ProductAttributeValue.CreateText(tenantId, productId, definition.Id, text);
    }

    private static Result<ProductAttributeValue> BuildSelectValue(
        Guid tenantId,
        Guid productId,
        ProductAttributeDefinition definition,
        JsonElement value)
    {
        if (value.ValueKind != JsonValueKind.String)
        {
            return CatalogErrors.InvalidAttributeValue(definition.Key, "Expected a string option value.");
        }

        var raw = value.GetString();
        if (string.IsNullOrWhiteSpace(raw))
        {
            return CatalogErrors.InvalidAttributeValue(definition.Key, "Select value cannot be empty.");
        }

        var options = CatalogJsonHelper.Deserialize<IReadOnlyList<AttributeOptionDto>>(definition.OptionsJson);
        if (options is null || options.Count == 0)
        {
            return CatalogErrors.InvalidAttributeValue(definition.Key, "No valid options are configured for this attribute.");
        }

        var trimmed = raw.Trim();
        var matched = options.FirstOrDefault(o =>
            string.Equals(o.Value, trimmed, StringComparison.OrdinalIgnoreCase));

        if (matched is null)
        {
            return CatalogErrors.InvalidAttributeValue(definition.Key, $"Value '{trimmed}' is not a valid option.");
        }

        return ProductAttributeValue.CreateSelect(tenantId, productId, definition.Id, matched.Value);
    }

    private static Result<ProductAttributeValue> BuildMultiSelectValue(
        Guid tenantId,
        Guid productId,
        ProductAttributeDefinition definition,
        JsonElement value)
    {
        if (value.ValueKind != JsonValueKind.Array)
        {
            return CatalogErrors.InvalidAttributeValue(definition.Key, "Expected an array of string option values.");
        }

        var itemCount = value.GetArrayLength();
        if (definition.IsRequired && itemCount == 0)
        {
            return CatalogErrors.InvalidAttributeValue(definition.Key, "At least one option must be selected.");
        }

        var options = CatalogJsonHelper.Deserialize<IReadOnlyList<AttributeOptionDto>>(definition.OptionsJson);
        if (options is null || options.Count == 0)
        {
            return CatalogErrors.InvalidAttributeValue(definition.Key, "No valid options are configured for this attribute.");
        }

        var optionsByValue = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (var option in options)
        {
            if (!string.IsNullOrWhiteSpace(option.Value))
            {
                optionsByValue.TryAdd(option.Value.Trim(), option.Value);
            }
        }

        var canonicalValues = new List<string>(itemCount);
        var seenValues = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var element in value.EnumerateArray())
        {
            if (element.ValueKind != JsonValueKind.String)
            {
                return CatalogErrors.InvalidAttributeValue(definition.Key, "All multi-select items must be strings.");
            }

            var raw = element.GetString();
            if (string.IsNullOrWhiteSpace(raw))
            {
                return CatalogErrors.InvalidAttributeValue(definition.Key, "Multi-select items cannot be empty.");
            }

            var trimmed = raw.Trim();
            if (!optionsByValue.TryGetValue(trimmed, out var canonicalValue))
            {
                return CatalogErrors.InvalidAttributeValue(definition.Key, $"Value '{trimmed}' is not a valid option.");
            }

            if (!seenValues.Add(canonicalValue))
            {
                return CatalogErrors.InvalidAttributeValue(definition.Key, $"Duplicate option '{canonicalValue}' is not allowed.");
            }

            canonicalValues.Add(canonicalValue);
        }

        var serialized = CatalogJsonHelper.Serialize(canonicalValues);
        return ProductAttributeValue.CreateMultiSelect(tenantId, productId, definition.Id, serialized);
    }

    private static Result<ProductAttributeValue> BuildRangeValue(
        Guid tenantId,
        Guid productId,
        ProductAttributeDefinition definition,
        JsonElement value)
    {
        if (value.ValueKind != JsonValueKind.Number || !value.TryGetDecimal(out var numericValue))
        {
            return CatalogErrors.InvalidAttributeValue(definition.Key, "Expected a numeric value.");
        }

        var bounds = CatalogJsonHelper.Deserialize<RangeBoundsDto>(definition.RangeBoundsJson);
        if (bounds is not null && (numericValue < bounds.Min || numericValue > bounds.Max))
        {
            return CatalogErrors.InvalidAttributeValue(
                definition.Key,
                $"Value {numericValue} must be between {bounds.Min} and {bounds.Max}.");
        }

        return ProductAttributeValue.CreateRange(tenantId, productId, definition.Id, numericValue);
    }

    private static Result<ProductAttributeValue> BuildBooleanValue(
        Guid tenantId,
        Guid productId,
        ProductAttributeDefinition definition,
        JsonElement value)
    {
        if (value.ValueKind is not (JsonValueKind.True or JsonValueKind.False))
        {
            return CatalogErrors.InvalidAttributeValue(definition.Key, "Expected a boolean value.");
        }

        return ProductAttributeValue.CreateBoolean(tenantId, productId, definition.Id, value.GetBoolean());
    }
}
