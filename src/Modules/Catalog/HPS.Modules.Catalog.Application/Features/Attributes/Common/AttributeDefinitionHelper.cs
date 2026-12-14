using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Application.Features.Attributes.Common;

internal static class AttributeDefinitionHelper
{
    public static bool HasValidAndUniqueOptions(IReadOnlyList<AttributeOptionDto>? options)
    {
        if (options is null || options.Count < 1)
        {
            return false;
        }

        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var option in options)
        {
            if (option is null ||
                string.IsNullOrWhiteSpace(option.Value) ||
                string.IsNullOrWhiteSpace(option.Label))
            {
                return false;
            }

            if (!seen.Add(option.Value.Trim()))
            {
                return false;
            }
        }

        return true;
    }

    public static bool HasValidCategoryScope(IReadOnlyList<string>? categoryScope)
    {
        return categoryScope is null || categoryScope.All(slug => !string.IsNullOrWhiteSpace(slug));
    }

    public static (string? OptionsJson, string? RangeBoundsJson, string? CategoryScopeJson) SerializeMetadata(
        CatalogAttributeDataType dataType,
        IReadOnlyList<AttributeOptionDto>? options,
        RangeBoundsDto? rangeBounds,
        IReadOnlyList<string>? categoryScope)
    {
        string? optionsJson = null;
        if (dataType is CatalogAttributeDataType.Select or CatalogAttributeDataType.MultiSelect &&
            options is not null)
        {
            var normalizedOptions = options
                .Select(o => new AttributeOptionDto(o.Value.Trim(), o.Label.Trim(), o.Meta))
                .ToArray();
            optionsJson = CatalogJsonHelper.Serialize(normalizedOptions);
        }

        var rangeBoundsJson = dataType == CatalogAttributeDataType.Range && rangeBounds is not null
            ? CatalogJsonHelper.Serialize(rangeBounds)
            : null;

        var categoryScopeJson = CatalogJsonHelper.SerializeCategoryScope(categoryScope);

        return (optionsJson, rangeBoundsJson, categoryScopeJson);
    }
}
