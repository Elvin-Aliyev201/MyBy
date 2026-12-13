using System.Text.Json;
using HPS.BuildingBlocks.Application.Abstractions;

namespace HPS.Modules.Catalog.Application.Features.Common;

internal static class StorefrontModuleGuardHelper
{
    private const string ModulesProperty = "modules";
    private const string ProductsProperty = "products";
    private const string CategoriesProperty = "categories";
    private const string BrandsProperty = "brands";
    private const string ReviewsProperty = "reviews";
    private const string VariantsProperty = "variants";

    public readonly record struct StorefrontModuleState(
        bool ProductsEnabled,
        bool CategoriesEnabled,
        bool BrandsEnabled,
        bool ReviewsEnabled,
        bool VariantsEnabled);

    public static async Task<bool> IsProductsModuleEnabledAsync(
        IStoreConfigReader storeConfigReader,
        string normalizedStoreSlug,
        CancellationToken cancellationToken)
    {
        var state = await GetModuleStateAsync(storeConfigReader, normalizedStoreSlug, cancellationToken);
        return state.ProductsEnabled;
    }

    public static async Task<StorefrontModuleState> GetModuleStateAsync(
        IStoreConfigReader storeConfigReader,
        string normalizedStoreSlug,
        CancellationToken cancellationToken)
    {
        var snapshot = await storeConfigReader.GetPublishedBySlugAsync(normalizedStoreSlug, cancellationToken);
        if (snapshot is null || string.IsNullOrWhiteSpace(snapshot.ConfigJson))
        {
            return new StorefrontModuleState(false, false, false, false, false);
        }

        try
        {
            using var document = JsonDocument.Parse(snapshot.ConfigJson);
            if (!TryGetPropertyIgnoreCase(document.RootElement, ModulesProperty, out var modulesElement) ||
                modulesElement.ValueKind != JsonValueKind.Object)
            {
                return new StorefrontModuleState(false, false, false, false, false);
            }

            var productsEnabled = !TryGetPropertyIgnoreCase(modulesElement, ProductsProperty, out var productsElement)
                || productsElement.ValueKind != JsonValueKind.False;

            var categoriesEnabled = !TryGetPropertyIgnoreCase(modulesElement, CategoriesProperty, out var categoriesElement)
                || categoriesElement.ValueKind != JsonValueKind.False;

            var brandsEnabled = TryGetPropertyIgnoreCase(modulesElement, BrandsProperty, out var brandsElement)
                && brandsElement.ValueKind == JsonValueKind.True;

            var reviewsEnabled = TryGetPropertyIgnoreCase(modulesElement, ReviewsProperty, out var reviewsElement)
                && reviewsElement.ValueKind == JsonValueKind.True;

            var variantsEnabled = TryGetPropertyIgnoreCase(modulesElement, VariantsProperty, out var variantsElement)
                && variantsElement.ValueKind == JsonValueKind.True;

            return new StorefrontModuleState(productsEnabled, categoriesEnabled, brandsEnabled, reviewsEnabled, variantsEnabled);
        }
        catch (JsonException)
        {
            return new StorefrontModuleState(false, false, false, false, false);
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
