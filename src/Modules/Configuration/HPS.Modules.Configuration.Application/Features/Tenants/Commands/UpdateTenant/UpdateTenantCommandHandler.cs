using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;

namespace HPS.Modules.Configuration.Application.Features.Tenants.Commands.UpdateTenant;

public sealed class UpdateTenantCommandHandler(
    ITenantRepository tenantRepository,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext)
    : ICommandHandler<UpdateTenantCommand, TenantResponse>
{
    public async Task<Result<TenantResponse>> HandleAsync(
        UpdateTenantCommand command,
        CancellationToken cancellationToken)
    {
        var tenantResult = await TenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantRepository,
            currentUserContext,
            command.TenantId,
            trackChanges: true,
            cancellationToken);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var tenant = tenantResult.Value;
        tenant.Rename(command.Name);
        tenant.UpdateBranding(command.LogoUrl, command.FaviconUrl);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return tenant.ToTenantResponse();
    }
}
