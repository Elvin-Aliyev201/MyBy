using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Enums;

namespace HPS.Modules.Configuration.Application.Features.Tenants.Commands.ChangeTenantStatus;

public sealed class ChangeTenantStatusCommandHandler(
    ITenantRepository tenantRepository,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext)
    : ICommandHandler<ChangeTenantStatusCommand, TenantResponse>
{
    public async Task<Result<TenantResponse>> HandleAsync(
        ChangeTenantStatusCommand command,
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

        if (command.Status == TenantStatus.Active)
        {
            tenant.Activate();
        }
        else
        {
            tenant.Suspend();
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return tenant.ToTenantResponse();
    }
}
