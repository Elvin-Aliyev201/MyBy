using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Categories.Commands.DeleteCategory;

public sealed class DeleteCategoryCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICategoryRepository categoryRepository,
    IProductRepository productRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<DeleteCategoryCommand>
{
    public async Task<Result> HandleAsync(
        DeleteCategoryCommand command,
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

        var category = await categoryRepository.GetByIdAsync(command.CategoryId, cancellationToken);
        if (category is null || category.TenantId != command.TenantId)
        {
            return CatalogErrors.CategoryNotFound;
        }

        var allCategories = await categoryRepository.GetByTenantAsync(command.TenantId, cancellationToken);
        if (allCategories.Any(c => c.ParentId == command.CategoryId))
        {
            return CatalogErrors.CategoryHasChildren;
        }

        var (_, productCount) = await productRepository.GetPagedAsync(
            command.TenantId,
            command.CategoryId,
            null,
            null,
            1,
            1,
            cancellationToken);
        if (productCount > 0)
        {
            return CatalogErrors.CategoryHasProducts;
        }

        categoryRepository.Remove(category);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        return Result.Success();
    }
}
