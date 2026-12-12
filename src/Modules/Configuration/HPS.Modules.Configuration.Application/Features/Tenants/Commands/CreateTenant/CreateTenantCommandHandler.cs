using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Tenants.Commands.CreateTenant;

public sealed class CreateTenantCommandHandler(
    ITenantRepository tenantRepository,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext)
    : ICommandHandler<CreateTenantCommand, TenantResponse>
{
    public async Task<Result<TenantResponse>> HandleAsync(
        CreateTenantCommand command,
        CancellationToken cancellationToken)
    {
        var userId = currentUserContext.UserId;
        if (!userId.HasValue || userId.Value == Guid.Empty)
        {
            return ConfigurationApplicationConstants.UnauthorizedError;
        }

        var normalizedSlug = command.Slug.Trim().ToLowerInvariant();
        var slugExists = await tenantRepository.ExistsBySlugAsync(normalizedSlug, cancellationToken);
        if (slugExists)
        {
            return ConfigurationErrors.TenantSlugAlreadyExists;
        }

        var tenant = Tenant.Create(userId.Value, normalizedSlug, command.Name);
        tenantRepository.Add(tenant);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return tenant.ToTenantResponse();
    }
}
