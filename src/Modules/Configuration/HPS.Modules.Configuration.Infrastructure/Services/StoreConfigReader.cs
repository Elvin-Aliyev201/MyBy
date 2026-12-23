using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.Modules.Configuration.Domain.Enums;
using HPS.Modules.Configuration.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Configuration.Infrastructure.Services;

public sealed class StoreConfigReader(
    ConfigurationDbContext dbContext,
    ICacheService cacheService) : IStoreConfigReader
{
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(5);

    public async Task<PublishedStoreConfigSnapshot?> GetPublishedBySlugAsync(
        string slug,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(slug))
        {
            return null;
        }

        var normalizedSlug = slug.Trim().ToUpperInvariant();
        var cacheKey = CacheKeys.StoreConfigBySlug(normalizedSlug);

        var cached = await cacheService.GetAsync<PublishedStoreConfigSnapshot>(cacheKey, cancellationToken);
        if (cached is not null)
        {
            return cached;
        }

        var tenant = await dbContext.Tenants
            .AsNoTracking()
            .Where(t => t.NormalizedSlug == normalizedSlug && t.Status == TenantStatus.Active)
            .Select(t => new
            {
                t.Id,
                t.Slug,
                t.Name
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (tenant is null)
        {
            return null;
        }

        var publishedVersion = await dbContext.StoreConfigVersions
            .AsNoTracking()
            .Where(v => v.TenantId == tenant.Id && v.Status == ConfigVersionStatus.Published)
            .OrderByDescending(v => v.VersionNumber)
            .Select(v => new
            {
                v.VersionNumber,
                v.PublishedAtUtc,
                v.ConfigJson
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (publishedVersion is null)
        {
            return null;
        }

        var layoutSlots = await dbContext.LayoutSlots
            .AsNoTracking()
            .OrderBy(s => s.SlotKey)
            .Select(s => new LayoutSlotSnapshot(
                s.SlotKey,
                s.DisplayName,
                s.AllowedWidgetTypesJson,
                s.MaxWidgets,
                s.LayoutOrientation,
                s.ResponsiveBehavior))
            .ToListAsync(cancellationToken);

        var snapshot = new PublishedStoreConfigSnapshot(
            tenant.Id,
            tenant.Slug,
            tenant.Name,
            publishedVersion.VersionNumber,
            publishedVersion.PublishedAtUtc,
            publishedVersion.ConfigJson,
            layoutSlots);

        await cacheService.SetAsync(cacheKey, snapshot, CacheDuration, cancellationToken);

        return snapshot;
    }
}
