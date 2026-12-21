using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Attributes.Commands.DeleteAttributeDefinition;

public sealed class DeleteAttributeDefinitionCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductAttributeDefinitionRepository attributeDefinitionRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<DeleteAttributeDefinitionCommand>
{
    public async Task<Result> HandleAsync(
        DeleteAttributeDefinitionCommand command,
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

        var definition = await attributeDefinitionRepository.GetByIdAsync(
            command.AttributeDefinitionId,
            cancellationToken);
        if (definition is null || definition.TenantId != command.TenantId)
        {
            return CatalogErrors.AttributeNotFound;
        }

        var inUse = await attributeDefinitionRepository.HasProductValuesAsync(
            command.TenantId,
            definition.Id,
            cancellationToken);
        if (inUse)
        {
            return CatalogErrors.AttributeInUseCannotDelete;
        }

        attributeDefinitionRepository.Remove(definition);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        return Result.Success();
    }
}
