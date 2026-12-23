using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Categories.Commands.UpdateCategory;

public sealed class UpdateCategoryCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICategoryRepository categoryRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<UpdateCategoryCommand, CategoryResponse>
{
    public async Task<Result<CategoryResponse>> HandleAsync(
        UpdateCategoryCommand command,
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

        var normalizedSlug = command.Slug.Trim().ToLowerInvariant();
        var slugExists = await categoryRepository.ExistsBySlugAsync(
            command.TenantId,
            normalizedSlug,
            excludeCategoryId: command.CategoryId,
            cancellationToken);
        if (slugExists)
        {
            return CatalogErrors.CategorySlugAlreadyExists;
        }

        if (command.ParentId.HasValue)
        {
            if (command.ParentId.Value == command.CategoryId)
            {
                return CatalogErrors.CategoryCycleDetected;
            }

            var tenantCategories = await categoryRepository.GetByTenantAsync(
                command.TenantId,
                cancellationToken);
            var categoriesById = tenantCategories.ToDictionary(c => c.Id);

            if (!categoriesById.ContainsKey(command.ParentId.Value))
            {
                return CatalogErrors.CategoryParentNotFound;
            }

            var visited = new HashSet<Guid> { command.CategoryId };
            Guid? currentParentId = command.ParentId;

            while (currentParentId.HasValue)
            {
                if (!visited.Add(currentParentId.Value))
                {
                    return CatalogErrors.CategoryCycleDetected;
                }

                if (!categoriesById.TryGetValue(currentParentId.Value, out var parentCategory))
                {
                    break;
                }

                currentParentId = parentCategory.ParentId;
            }
        }

        category.Update(
            command.ParentId,
            normalizedSlug,
            command.DisplayName,
            command.SortOrder,
            command.IsActive);

        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        return category.ToCategoryResponse();
    }
}
