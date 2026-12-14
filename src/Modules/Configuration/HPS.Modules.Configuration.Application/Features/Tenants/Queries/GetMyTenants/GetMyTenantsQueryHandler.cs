using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;

namespace HPS.Modules.Configuration.Application.Features.Tenants.Queries.GetMyTenants;

public sealed class GetMyTenantsQueryHandler(
    ITenantRepository tenantRepository,
    ICurrentUserContext currentUserContext)
    : IQueryHandler<GetMyTenantsQuery, IReadOnlyList<TenantResponse>>
{
    public async Task<Result<IReadOnlyList<TenantResponse>>> HandleAsync(
        GetMyTenantsQuery query,
        CancellationToken cancellationToken)
    {
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return ConfigurationApplicationConstants.UnauthorizedError;
        }

        var tenants = await tenantRepository.GetAccessibleByUserIdAsync(userId.Value, cancellationToken);
        IReadOnlyList<TenantResponse> response = tenants
            .Select(t => t.ToTenantResponse())
            .ToList();

        return Result.Success(response);
    }
}
