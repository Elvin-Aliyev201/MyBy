using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Domain.Entities;

namespace HPS.Modules.Catalog.Application.Abstractions;

public interface IAttributeValueValidator
{
    Result<IReadOnlyList<ProductAttributeValue>> ValidateAndBuild(
        Guid tenantId,
        Guid productId,
        string categorySlug,
        IReadOnlyList<ProductAttributeDefinition> definitions,
        IReadOnlyList<ProductAttributeInput> inputs);
}
