using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Attributes.Common;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Attributes.Commands.CreateAttributeDefinition;

public sealed class CreateAttributeDefinitionCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductAttributeDefinitionRepository attributeDefinitionRepository,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<CreateAttributeDefinitionCommand, AttributeDefinitionResponse>
{
    public async Task<Result<AttributeDefinitionResponse>> HandleAsync(
        CreateAttributeDefinitionCommand command,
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

        var normalizedKey = command.Key.Trim().ToLowerInvariant();
        var keyExists = await attributeDefinitionRepository.ExistsByKeyAsync(
            command.TenantId,
            normalizedKey,
            excludeAttributeId: null,
            cancellationToken);
        if (keyExists)
        {
            return CatalogErrors.AttributeKeyAlreadyExists;
        }

        var (optionsJson, rangeBoundsJson, categoryScopeJson) = AttributeDefinitionHelper.SerializeMetadata(
            command.DataType,
            command.Options,
            command.RangeBounds,
            command.CategoryScope);

        var definition = ProductAttributeDefinition.Create(
            command.TenantId,
            normalizedKey,
            command.DisplayName,
            command.DataType,
            command.Unit,
            optionsJson,
            rangeBoundsJson,
            categoryScopeJson,
            command.IsFilterable,
            command.IsSearchable,
            command.IsRequired);

        attributeDefinitionRepository.Add(definition);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);

        return definition.ToAttributeDefinitionResponse();
    }
}
