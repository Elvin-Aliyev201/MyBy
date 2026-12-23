using System.Text.Json;
using HPS.Api.Services;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.Modules.Catalog.Domain.Enums;
using HPS.Modules.Catalog.Infrastructure.Persistence;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Enums;
using HPS.Modules.Configuration.Domain.Models;
using HPS.Modules.Configuration.Infrastructure.Persistence;
using HPS.Modules.Orders.Domain.Enums;
using HPS.Modules.Orders.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace HPS.Api.Controllers;

[ApiController]
[Authorize]
[EnableRateLimiting(RateLimitPolicyName)]
[Route(BaseRoute)]
public sealed class PilotMetricsController(
    ICurrentUserContext currentUser,
    ITenantAccessService tenantAccessService,
    ConfigurationDbContext configurationDbContext,
    CatalogDbContext catalogDbContext,
    OrdersDbContext ordersDbContext,
    PilotTelemetryService telemetry) : ControllerBase
{
    private const string BaseRoute = "api/v1/pilot";
    private const string MetricsRoute = "metrics";
    private const string RateLimitPolicyName = "api";
    private const string SlotProfileSeparator = "|";
    private const double P95TargetMsValue = 300.0;

    private static readonly JsonSerializerOptions ConfigJsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    [HttpGet(MetricsRoute)]
    [ProducesResponseType(typeof(PilotMetricsResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetMetrics(CancellationToken cancellationToken)
    {
        var userId = currentUser.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return Unauthorized();
        }

        var rawAccessibleTenantIds = await tenantAccessService.GetAccessibleTenantIdsAsync(
            userId.Value,
            cancellationToken);

        var accessibleTenantIds = new List<Guid>(rawAccessibleTenantIds.Count);
        foreach (var tenantId in rawAccessibleTenantIds)
        {
            var accessDecision = await tenantAccessService.CheckAccessAsync(
                tenantId,
                userId.Value,
                TenantPermissions.AnalyticsView,
                cancellationToken);

            if (accessDecision.HasAccess)
            {
                accessibleTenantIds.Add(tenantId);
            }
        }

        var tenants = accessibleTenantIds.Count == 0
            ? []
            : await configurationDbContext.Tenants
                .AsNoTracking()
                .Where(t => accessibleTenantIds.Contains(t.Id))
                .OrderBy(t => t.CreatedAtUtc)
                .ToListAsync(cancellationToken);

        var tenantIds = tenants.Select(t => t.Id).ToList();

        var configVersions = tenantIds.Count == 0
            ? []
            : await configurationDbContext.StoreConfigVersions
                .AsNoTracking()
                .Where(v => tenantIds.Contains(v.TenantId))
                .ToListAsync(cancellationToken);

        var categories = tenantIds.Count == 0
            ? []
            : await catalogDbContext.Categories
                .AsNoTracking()
                .Where(c => tenantIds.Contains(c.TenantId))
                .Select(c => new TenantCategoryProjection(c.TenantId))
                .ToListAsync(cancellationToken);

        var products = tenantIds.Count == 0
            ? []
            : await catalogDbContext.Products
                .AsNoTracking()
                .Where(p => tenantIds.Contains(p.TenantId))
                .Select(p => new TenantProductProjection(p.TenantId, p.Status))
                .ToListAsync(cancellationToken);

        var orders = tenantIds.Count == 0
            ? []
            : await ordersDbContext.Orders
                .AsNoTracking()
                .Where(o => tenantIds.Contains(o.TenantId))
                .Select(o => new TenantOrderProjection(o.TenantId, o.Status, o.TotalAmount))
                .ToListAsync(cancellationToken);

        var versionsByTenant = configVersions
            .GroupBy(v => v.TenantId)
            .ToDictionary(g => g.Key, g => g.ToList());

        var productsByTenant = products
            .GroupBy(p => p.TenantId)
            .ToDictionary(g => g.Key, g => g.ToList());

        var ordersByTenant = orders
            .GroupBy(o => o.TenantId)
            .ToDictionary(g => g.Key, g => g.ToList());

        var configuredStores = 0;
        var publishedStores = 0;
        var totalCustomAttributes = 0;
        var totalCustomFilters = 0;
        var totalCustomSearches = 0;
        var uniqueSlots = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var distinctProfiles = new HashSet<string>(StringComparer.Ordinal);
        var storeSummaries = new List<PilotStoreSummary>(tenants.Count);

        foreach (var tenant in tenants)
        {
            versionsByTenant.TryGetValue(tenant.Id, out var tenantVersions);
            tenantVersions ??= [];

            if (tenantVersions.Count > 0)
            {
                configuredStores++;
            }

            var publishedVersion = ResolvePublishedVersion(tenant, tenantVersions);
            var hasPublishedConfig = publishedVersion is not null;
            if (hasPublishedConfig)
            {
                publishedStores++;
            }

            var targetVersion = publishedVersion
                ?? tenantVersions.OrderByDescending(v => v.VersionNumber).FirstOrDefault();

            var document = TryDeserializeConfig(targetVersion?.ConfigJson);
            var activeSlots = ExtractActiveSlots(document);
            var attributesCount = document?.Attributes?.Count ?? 0;
            var filtersCount = document?.Filters?.Count ?? 0;
            var searchesCount = document?.Search?.Count ?? 0;

            totalCustomAttributes += attributesCount;
            totalCustomFilters += filtersCount;
            totalCustomSearches += searchesCount;

            foreach (var slot in activeSlots)
            {
                uniqueSlots.Add(slot);
            }

            if (activeSlots.Count > 0)
            {
                var profileKey = string.Join(
                    SlotProfileSeparator,
                    activeSlots.Select(s => s.ToLowerInvariant()).OrderBy(s => s, StringComparer.Ordinal));
                distinctProfiles.Add(profileKey);
            }

            var activeProductsCount = productsByTenant.TryGetValue(tenant.Id, out var tenantProducts)
                ? tenantProducts.Count(p => p.Status == ProductStatus.Active)
                : 0;

            var tenantOrders = ordersByTenant.TryGetValue(tenant.Id, out var foundOrders)
                ? foundOrders
                : [];
            var storeOrdersCount = tenantOrders.Count;
            var storeRevenue = tenantOrders
                .Where(o => o.Status != OrderStatus.Cancelled)
                .Sum(o => o.TotalAmount);

            storeSummaries.Add(new PilotStoreSummary(
                tenant.Id,
                tenant.Name,
                tenant.Slug,
                hasPublishedConfig,
                publishedVersion?.VersionNumber,
                activeSlots,
                attributesCount,
                filtersCount,
                searchesCount,
                activeProductsCount,
                storeOrdersCount,
                storeRevenue));
        }

        var tenantSlugs = tenants
            .Select(t => t.Slug)
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .ToList();

        var snapshot = telemetry.GetSnapshot(tenantIds, tenantSlugs);

        var funnel = new PilotFunnelMetrics(
            tenants.Count,
            configuredStores,
            publishedStores,
            categories.Count,
            products.Count,
            products.Count(p => p.Status == ProductStatus.Active));

        var configurability = new PilotConfigurabilityMetrics(
            totalCustomAttributes,
            totalCustomFilters,
            totalCustomSearches,
            uniqueSlots.OrderBy(s => s, StringComparer.OrdinalIgnoreCase).ToList(),
            distinctProfiles.Count,
            snapshot.ConfigValidationCount,
            snapshot.ConfigValidationFailureCount);

        var commerceAndPerformance = new PilotCommerceAndPerformanceMetrics(
            orders.Count,
            orders.Count(o => o.Status is OrderStatus.Confirmed or OrderStatus.Completed),
            orders.Where(o => o.Status != OrderStatus.Cancelled).Sum(o => o.TotalAmount),
            snapshot.DiscoveryRequestCount,
            snapshot.DiscoverySearchCount,
            snapshot.DiscoveryP50Ms,
            snapshot.DiscoveryP95Ms,
            snapshot.DiscoveryAvgMs,
            P95TargetMsValue,
            snapshot.DiscoveryP95Ms <= P95TargetMsValue);

        return Ok(new PilotMetricsResponse(
            funnel,
            configurability,
            commerceAndPerformance,
            storeSummaries));
    }

    private static StoreConfigVersion? ResolvePublishedVersion(
        Tenant tenant,
        IReadOnlyList<StoreConfigVersion> tenantVersions)
    {
        if (tenant.ActiveConfigVersionId.HasValue)
        {
            var activeVersion = tenantVersions.FirstOrDefault(v => v.Id == tenant.ActiveConfigVersionId.Value);
            if (activeVersion is not null)
            {
                return activeVersion;
            }
        }

        return tenantVersions
            .Where(v => v.Status == ConfigVersionStatus.Published)
            .OrderByDescending(v => v.VersionNumber)
            .FirstOrDefault();
    }

    private static StoreConfigDocument? TryDeserializeConfig(string? configJson)
    {
        if (string.IsNullOrWhiteSpace(configJson))
        {
            return null;
        }

        try
        {
            return JsonSerializer.Deserialize<StoreConfigDocument>(configJson, ConfigJsonOptions);
        }
        catch (JsonException)
        {
            return null;
        }
        catch (NotSupportedException)
        {
            return null;
        }
    }

    private static IReadOnlyList<string> ExtractActiveSlots(StoreConfigDocument? document)
    {
        if (document?.Layout?.ActiveSlots is null || document.Layout.ActiveSlots.Count == 0)
        {
            return [];
        }

        return document.Layout.ActiveSlots
            .Where(slot => !string.IsNullOrWhiteSpace(slot))
            .Select(slot => slot.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    private sealed record TenantCategoryProjection(Guid TenantId);

    private sealed record TenantProductProjection(Guid TenantId, ProductStatus Status);

    private sealed record TenantOrderProjection(Guid TenantId, OrderStatus Status, decimal TotalAmount);
}

public sealed record PilotMetricsResponse(
    PilotFunnelMetrics Funnel,
    PilotConfigurabilityMetrics Configurability,
    PilotCommerceAndPerformanceMetrics CommerceAndPerformance,
    IReadOnlyList<PilotStoreSummary> Stores);

public sealed record PilotFunnelMetrics(
    int TotalStores,
    int ConfiguredStores,
    int PublishedStores,
    int TotalCategories,
    int TotalProducts,
    int ActiveProducts);

public sealed record PilotConfigurabilityMetrics(
    int TotalCustomAttributes,
    int TotalCustomFilters,
    int TotalCustomSearches,
    IReadOnlyList<string> UniqueActiveSlots,
    int DistinctPlacementProfiles,
    long ValidationAttempts,
    long ValidationFailures);

public sealed record PilotCommerceAndPerformanceMetrics(
    int TotalOrders,
    int CompletedOrConfirmedOrders,
    decimal TotalRevenue,
    long DiscoveryRequestCount,
    long DiscoverySearchCount,
    double DiscoveryP50Ms,
    double DiscoveryP95Ms,
    double DiscoveryAvgMs,
    double P95TargetMs,
    bool P95GatePassed);

public sealed record PilotStoreSummary(
    Guid TenantId,
    string Name,
    string Slug,
    bool HasPublishedConfig,
    int? PublishedVersionNumber,
    IReadOnlyList<string> ActiveSlots,
    int CustomAttributesCount,
    int CustomFiltersCount,
    int CustomSearchesCount,
    int ActiveProductsCount,
    int OrdersCount,
    decimal Revenue);
