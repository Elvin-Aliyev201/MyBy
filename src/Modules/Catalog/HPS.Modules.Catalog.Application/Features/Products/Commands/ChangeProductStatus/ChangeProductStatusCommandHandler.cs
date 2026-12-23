using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Products.Commands.ChangeProductStatus;

public sealed class ChangeProductStatusCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductAttributeDefinitionRepository attributeDefinitionRepository,
    IProductRepository productRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<ChangeProductStatusCommand, ProductResponse>
{
    public async Task<Result<ProductResponse>> HandleAsync(
        ChangeProductStatusCommand command,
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

        var product = await productRepository.GetByIdWithAttributesAsync(
            command.TenantId,
            command.ProductId,
            cancellationToken);
        if (product is null)
        {
            return CatalogErrors.ProductNotFound;
        }

        product.SetStatus(command.Status);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        var definitions = await attributeDefinitionRepository.GetByTenantAsync(
            command.TenantId,
            cancellationToken);

        return product.ToProductResponse(definitions.ToDictionary(d => d.Id));
    }
}
