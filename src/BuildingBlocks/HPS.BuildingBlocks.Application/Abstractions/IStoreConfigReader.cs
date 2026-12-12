namespace HPS.BuildingBlocks.Application.Abstractions;

public sealed record LayoutSlotSnapshot(
    string SlotKey,
    string DisplayName,
    string AllowedWidgetTypesJson,
    int MaxWidgets,
    string LayoutOrientation,
    string ResponsiveBehavior);

public sealed record PublishedStoreConfigSnapshot(
    Guid TenantId,
    string Slug,
    string StoreName,
    int VersionNumber,
    DateTime? PublishedAtUtc,
    string ConfigJson,
    IReadOnlyList<LayoutSlotSnapshot> LayoutSlots);

public interface IStoreConfigReader
{
    Task<PublishedStoreConfigSnapshot?> GetPublishedBySlugAsync(
        string slug,
        CancellationToken cancellationToken = default);
}
