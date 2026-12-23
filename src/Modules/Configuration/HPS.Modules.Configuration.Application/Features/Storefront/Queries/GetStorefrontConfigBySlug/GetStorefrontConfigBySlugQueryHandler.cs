using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Storefront.Queries.GetStorefrontConfigBySlug;

public sealed class GetStorefrontConfigBySlugQueryHandler(
    ITenantRepository tenantRepository,
    IStoreConfigVersionRepository storeConfigVersionRepository,
    IStoreConfigSerializer storeConfigSerializer)
    : IQueryHandler<GetStorefrontConfigBySlugQuery, StorefrontConfigResponse>
{
    public async Task<Result<StorefrontConfigResponse>> HandleAsync(
        GetStorefrontConfigBySlugQuery query,
        CancellationToken cancellationToken)
    {
        var normalizedSlug = query.Slug.Trim().ToLowerInvariant();
        var tenant = await tenantRepository.GetBySlugAsync(normalizedSlug, cancellationToken);
        if (tenant is null || !tenant.IsActive)
        {
            return ConfigurationErrors.TenantNotFound;
        }

        var published = await storeConfigVersionRepository.GetPublishedAsNoTrackingByTenantAsync(
            tenant.Id,
            cancellationToken);
        if (published is null)
        {
            return ConfigurationErrors.NoActiveConfigPublished;
        }

        var deserializeResult = storeConfigSerializer.Deserialize(published.ConfigJson);
        if (deserializeResult.IsFailure)
        {
            return deserializeResult.Error;
        }

        return new StorefrontConfigResponse(
            tenant.Id,
            tenant.Slug,
            tenant.Name,
            published.VersionNumber,
            published.PublishedAtUtc,
            deserializeResult.Value,
            tenant.LogoUrl,
            tenant.FaviconUrl);
    }
}
