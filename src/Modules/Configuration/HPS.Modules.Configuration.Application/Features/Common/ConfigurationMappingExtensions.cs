using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Domain.Entities;

namespace HPS.Modules.Configuration.Application.Features.Common;

internal static class ConfigurationMappingExtensions
{
    public static TenantResponse ToTenantResponse(this Tenant tenant)
    {
        return new TenantResponse(
            tenant.Id,
            tenant.OwnerUserId,
            tenant.Slug,
            tenant.Name,
            tenant.Status,
            tenant.ActiveConfigVersionId,
            tenant.CreatedAtUtc,
            tenant.UpdatedAtUtc,
            tenant.LogoUrl,
            tenant.FaviconUrl);
    }

    public static StoreConfigVersionResponse ToStoreConfigVersionResponse(this StoreConfigVersion version)
    {
        return new StoreConfigVersionResponse(
            version.Id,
            version.TenantId,
            version.VersionNumber,
            version.Status,
            version.ConfigJson,
            version.ValidationErrorsJson,
            version.PublishedAtUtc,
            version.CreatedAtUtc,
            version.UpdatedAtUtc);
    }
}
