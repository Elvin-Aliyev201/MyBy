using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Attributes.Queries.GetAttributeDefinitions;

public sealed class GetAttributeDefinitionsQueryHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IProductAttributeDefinitionRepository attributeDefinitionRepository)
    : IQueryHandler<GetAttributeDefinitionsQuery, IReadOnlyList<AttributeDefinitionResponse>>
{
    public async Task<Result<IReadOnlyList<AttributeDefinitionResponse>>> HandleAsync(
        GetAttributeDefinitionsQuery query,
        CancellationToken cancellationToken)
    {
        var tenantResult = await CatalogTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            query.TenantId,
            cancellationToken,
            TenantPermissions.CatalogRead);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var definitions = await attributeDefinitionRepository.GetByTenantAsync(
            query.TenantId,
            cancellationToken);

        return definitions
            .OrderBy(d => d.Key, StringComparer.Ordinal)
            .Select(d => d.ToAttributeDefinitionResponse())
            .ToList();
    }
}
