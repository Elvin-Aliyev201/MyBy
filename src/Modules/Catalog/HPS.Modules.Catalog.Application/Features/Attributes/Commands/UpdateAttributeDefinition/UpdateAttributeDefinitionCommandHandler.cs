using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Attributes.Common;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Attributes.Commands.UpdateAttributeDefinition;

public sealed class UpdateAttributeDefinitionCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductAttributeDefinitionRepository attributeDefinitionRepository,
    ICatalogUnitOfWork unitOfWork)
    : ICommandHandler<UpdateAttributeDefinitionCommand, AttributeDefinitionResponse>
{
    public async Task<Result<AttributeDefinitionResponse>> HandleAsync(
        UpdateAttributeDefinitionCommand command,
        CancellationToken cancellationToken)
    {
        var tenantResult = await CatalogTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            command.TenantId,
            cancellationToken);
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

        if (command.DataType != definition.DataType)
        {
            var inUse = await attributeDefinitionRepository.HasProductValuesAsync(
                command.TenantId,
                definition.Id,
                cancellationToken);
            if (inUse)
            {
                return CatalogErrors.AttributeInUseCannotModifyType;
            }
        }

        var (optionsJson, rangeBoundsJson, categoryScopeJson) = AttributeDefinitionHelper.SerializeMetadata(
            command.DataType,
            command.Options,
            command.RangeBounds,
            command.CategoryScope);

        definition.Update(
            command.DisplayName,
            command.DataType,
            command.Unit,
            optionsJson,
            rangeBoundsJson,
            categoryScopeJson,
            command.IsFilterable,
            command.IsSearchable,
            command.IsRequired);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return definition.ToAttributeDefinitionResponse();
    }
}
