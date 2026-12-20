using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Brands.Commands.CreateBrand;

public sealed class CreateBrandCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IBrandRepository brandRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<CreateBrandCommand, BrandResponse>
{
    public async Task<Result<BrandResponse>> HandleAsync(
        CreateBrandCommand command,
        CancellationToken cancellationToken)
    {
        var tenantResult = await CatalogTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            command.TenantId,
            cancellationToken,
            TenantPermissions.CatalogManage);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var normalizedSlug = command.Slug.Trim().ToLowerInvariant();
        var slugExists = await brandRepository.ExistsBySlugAsync(
            command.TenantId,
            normalizedSlug,
            excludeBrandId: null,
            cancellationToken);
        if (slugExists)
        {
            return CatalogErrors.BrandSlugAlreadyExists;
        }

        var brand = Brand.Create(
            command.TenantId,
            command.Name,
            normalizedSlug,
            command.LogoUrl,
            command.SortOrder,
            command.IsActive);

        brandRepository.Add(brand);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        return brand.ToBrandResponse();
    }
}
