using System.Text.Json;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Common;

internal sealed record ConfigDocModules
{
    public bool Cart { get; init; }
    public bool Orders { get; init; }
    public bool Coupons { get; init; }
    public bool Shipping { get; init; }
    public bool Variants { get; init; }
    public bool Customers { get; init; }
}

internal sealed record ConfigShippingMethod
{
    public string Id { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public decimal Price { get; init; }
    public decimal? FreeOverAmount { get; init; }
    public bool Enabled { get; init; } = true;
}

internal sealed record StoreConfigFeaturesDocument
{
    public ConfigDocModules? Modules { get; init; }
    public IReadOnlyList<ConfigShippingMethod>? ShippingMethods { get; init; }
}

internal sealed record CheckoutStoreContext(
    Guid TenantId,
    bool CouponsEnabled,
    bool ShippingEnabled,
    bool VariantsEnabled,
    IReadOnlyList<ConfigShippingMethod> ShippingMethods,
    IReadOnlyList<ConfigShippingMethod> EnabledShippingMethods);

internal sealed record CartStoreContext(
    Guid TenantId,
    bool VariantsEnabled);

internal static class StoreModuleGuardHelper
{
    private static readonly JsonSerializerOptions ConfigJsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly record struct StoreModuleContext(
        Guid TenantId,
        bool CartEnabled,
        bool OrdersEnabled,
        bool CouponsEnabled,
        bool ShippingEnabled,
        bool VariantsEnabled,
        bool CustomersEnabled,
        IReadOnlyList<ConfigShippingMethod> ShippingMethods);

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

    public static async Task<Result<CartStoreContext>> EnsureCartContextAsync(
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

        return new CartStoreContext(contextResult.Value.TenantId, contextResult.Value.VariantsEnabled);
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

    public static async Task<Result<Guid>> EnsureCouponsEnabledAsync(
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

        return contextResult.Value.CouponsEnabled
            ? contextResult.Value.TenantId
            : OrdersErrors.CouponsModuleDisabled;
    }

    public static async Task<Result<Guid>> EnsureCustomersEnabledAsync(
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

        return contextResult.Value.CustomersEnabled
            ? contextResult.Value.TenantId
            : OrdersErrors.CustomersModuleDisabled;
    }

    public static async Task<Result<CheckoutStoreContext>> EnsureCheckoutContextAsync(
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

        var enabledShippingMethods = contextResult.Value.ShippingMethods
            .Where(m => m.Enabled)
            .ToList();

        return new CheckoutStoreContext(
            contextResult.Value.TenantId,
            contextResult.Value.CouponsEnabled,
            contextResult.Value.ShippingEnabled,
            contextResult.Value.VariantsEnabled,
            contextResult.Value.ShippingMethods,
            enabledShippingMethods);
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
            return new StoreModuleContext(tenant.Id, false, false, false, false, false, false, []);
        }

        var doc = ParseConfigDocument(snapshot.ConfigJson);
        var modules = doc.Modules;
        var shippingMethods = doc.ShippingMethods ?? [];

        return new StoreModuleContext(
            tenant.Id,
            modules?.Cart ?? false,
            modules?.Orders ?? false,
            modules?.Coupons ?? false,
            modules?.Shipping ?? false,
            modules?.Variants ?? false,
            modules?.Customers ?? false,
            shippingMethods);
    }

    private static StoreConfigFeaturesDocument ParseConfigDocument(string configJson)
    {
        if (string.IsNullOrWhiteSpace(configJson))
        {
            return new StoreConfigFeaturesDocument();
        }

        try
        {
            return JsonSerializer.Deserialize<StoreConfigFeaturesDocument>(configJson, ConfigJsonOptions)
                ?? new StoreConfigFeaturesDocument();
        }
        catch (JsonException)
        {
            return new StoreConfigFeaturesDocument();
        }
    }
}
