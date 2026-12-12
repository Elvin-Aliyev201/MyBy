using System.Text.Json;
using HPS.BuildingBlocks.Application.Abstractions;

namespace HPS.Modules.Catalog.Application.Features.Common;

internal static class StorefrontModuleGuardHelper
{
    private const string ModulesProperty = "modules";
    private const string ProductsProperty = "products";

    public static async Task<bool> IsProductsModuleEnabledAsync(
        IStoreConfigReader storeConfigReader,
        string normalizedStoreSlug,
        CancellationToken cancellationToken)
    {
        var snapshot = await storeConfigReader.GetPublishedBySlugAsync(normalizedStoreSlug, cancellationToken);
        if (snapshot is null || string.IsNullOrWhiteSpace(snapshot.ConfigJson))
        {
            return true;
        }

        try
        {
            using var document = JsonDocument.Parse(snapshot.ConfigJson);
            if (!TryGetPropertyIgnoreCase(document.RootElement, ModulesProperty, out var modulesElement) ||
                modulesElement.ValueKind != JsonValueKind.Object)
            {
                return true;
            }

            if (!TryGetPropertyIgnoreCase(modulesElement, ProductsProperty, out var productsElement))
            {
                return true;
            }

            return productsElement.ValueKind != JsonValueKind.False;
        }
        catch (JsonException)
        {
            return true;
        }
    }

    private static bool TryGetPropertyIgnoreCase(
        JsonElement element,
        string propertyName,
        out JsonElement value)
    {
        if (element.ValueKind != JsonValueKind.Object)
        {
            value = default;
            return false;
        }

        if (element.TryGetProperty(propertyName, out value))
        {
            return true;
        }

        foreach (var property in element.EnumerateObject())
        {
            if (string.Equals(property.Name, propertyName, StringComparison.OrdinalIgnoreCase))
            {
                value = property.Value;
                return true;
            }
        }

        value = default;
        return false;
    }
}
