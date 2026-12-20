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

namespace HPS.Modules.Catalog.Application.Features.Categories.Commands.CreateCategory;

public sealed class CreateCategoryCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICategoryRepository categoryRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<CreateCategoryCommand, CategoryResponse>
{
    public async Task<Result<CategoryResponse>> HandleAsync(
        CreateCategoryCommand command,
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
        var slugExists = await categoryRepository.ExistsBySlugAsync(
            command.TenantId,
            normalizedSlug,
            excludeCategoryId: null,
            cancellationToken);
        if (slugExists)
        {
            return CatalogErrors.CategorySlugAlreadyExists;
        }

        if (command.ParentId.HasValue)
        {
            var parent = await categoryRepository.GetByIdAsNoTrackingAsync(
                command.ParentId.Value,
                cancellationToken);
            if (parent is null || parent.TenantId != command.TenantId)
            {
                return CatalogErrors.CategoryParentNotFound;
            }
        }

        var category = Category.Create(
            command.TenantId,
            command.ParentId,
            normalizedSlug,
            command.DisplayName,
            command.SortOrder,
            command.IsActive);

        categoryRepository.Add(category);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        return category.ToCategoryResponse();
    }
}
