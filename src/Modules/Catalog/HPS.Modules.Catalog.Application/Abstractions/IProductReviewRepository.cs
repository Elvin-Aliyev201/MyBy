using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Domain.Entities;

namespace HPS.Modules.Catalog.Application.Abstractions;

public interface IProductReviewRepository : IRepository<ProductReview>
{
    Task<ProductReview?> GetByIdForTenantAsync(Guid tenantId, Guid reviewId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProductReview>> GetApprovedByProductAsync(Guid tenantId, Guid productId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ProductReviewDto>> GetByTenantWithProductTitleAsync(Guid tenantId, CancellationToken cancellationToken = default);
}
