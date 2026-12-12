using System.Text.Json;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Common;

internal static class StoreModuleGuardHelper
{
    private readonly record struct StoreModuleContext(
        Guid TenantId,
        bool CartEnabled,
        bool OrdersEnabled);

    public static async Task<Result<Guid>> EnsureCartEnabledAsync(
        ITenantLookupService tenantLookupService,
        IStoreConfigReader storeConfigReader,
        string storeSlug,
        CancellationToken cancellationToken)
    {
        var contextResult = await ResolveModuleContextAsync(
            tenantLookupService,
            storeConfigReader,
            storeSlug,
            cancellationToken);

        if (contextResult.IsFailure)
        {
            return contextResult.Error;
        }

        return contextResult.Value.CartEnabled
            ? contextResult.Value.TenantId
            : OrdersErrors.CartModuleDisabled;
    }

    public static async Task<Result<Guid>> EnsureOrdersEnabledAsync(
        ITenantLookupService tenantLookupService,
        IStoreConfigReader storeConfigReader,
        string storeSlug,
        CancellationToken cancellationToken)
    {
        var contextResult = await ResolveModuleContextAsync(
            tenantLookupService,
            storeConfigReader,
            storeSlug,
            cancellationToken);

        if (contextResult.IsFailure)
        {
            return contextResult.Error;
        }

        return contextResult.Value.OrdersEnabled
            ? contextResult.Value.TenantId
            : OrdersErrors.OrdersModuleDisabled;
    }

    public static async Task<Result<Guid>> EnsureCheckoutEnabledAsync(
        ITenantLookupService tenantLookupService,
        IStoreConfigReader storeConfigReader,
        string storeSlug,
        CancellationToken cancellationToken)
    {
        var contextResult = await ResolveModuleContextAsync(
            tenantLookupService,
            storeConfigReader,
            storeSlug,
            cancellationToken);

        if (contextResult.IsFailure)
        {
            return contextResult.Error;
        }

        if (!contextResult.Value.CartEnabled)
        {
            return OrdersErrors.CartModuleDisabled;
        }

        if (!contextResult.Value.OrdersEnabled)
        {
            return OrdersErrors.OrdersModuleDisabled;
        }

        return contextResult.Value.TenantId;
    }

    private static async Task<Result<StoreModuleContext>> ResolveModuleContextAsync(
        ITenantLookupService tenantLookupService,
        IStoreConfigReader storeConfigReader,
        string storeSlug,
        CancellationToken cancellationToken)
    {
        var normalizedSlug = storeSlug.Trim();
        var tenant = await tenantLookupService.GetBySlugAsync(normalizedSlug, cancellationToken);
        if (tenant is null || !tenant.IsActive)
        {
            return OrdersErrors.TenantNotFound;
        }

        var snapshot = await storeConfigReader.GetPublishedBySlugAsync(normalizedSlug, cancellationToken);
        if (snapshot is null)
        {
            return new StoreModuleContext(tenant.Id, false, false);
        }

        var (cartEnabled, ordersEnabled) = ParseModuleFlags(snapshot.ConfigJson);
        return new StoreModuleContext(tenant.Id, cartEnabled, ordersEnabled);
    }

    private static (bool CartEnabled, bool OrdersEnabled) ParseModuleFlags(string configJson)
    {
        if (string.IsNullOrWhiteSpace(configJson))
        {
            return (false, false);
        }

        try
        {
            using var document = JsonDocument.Parse(configJson);
            if (!TryGetPropertyIgnoreCase(document.RootElement, OrdersApplicationConstants.ModulesJsonProperty, out var modulesElement) ||
                modulesElement.ValueKind != JsonValueKind.Object)
            {
                return (false, false);
            }

            var cartEnabled = ReadBooleanFlag(modulesElement, OrdersApplicationConstants.CartModuleJsonProperty);
            var ordersEnabled = ReadBooleanFlag(modulesElement, OrdersApplicationConstants.OrdersModuleJsonProperty);
            return (cartEnabled, ordersEnabled);
        }
        catch (JsonException)
        {
            return (false, false);
        }
    }

    private static bool ReadBooleanFlag(JsonElement objectElement, string propertyName)
    {
        return TryGetPropertyIgnoreCase(objectElement, propertyName, out var propertyValue) &&
               propertyValue.ValueKind == JsonValueKind.True;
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
