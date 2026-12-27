using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.CloneConfigVersion;

public sealed class CloneConfigVersionCommandHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    IStoreConfigVersionRepository storeConfigVersionRepository,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext)
    : ICommandHandler<CloneConfigVersionCommand, StoreConfigVersionResponse>
{
    public async Task<Result<StoreConfigVersionResponse>> HandleAsync(
        CloneConfigVersionCommand command,
        CancellationToken cancellationToken)
    {
        var tenantResult = await TenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantRepository,
            tenantAccessService,
            currentUserContext,
            command.TenantId,
            TenantPermissions.StudioManage,
            trackChanges: false,
            cancellationToken);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var sourceVersion = await storeConfigVersionRepository.GetByTenantAndVersionIdAsNoTrackingAsync(
            command.TenantId,
            command.VersionId,
            cancellationToken);
        if (sourceVersion is null)
        {
            return ConfigurationErrors.ConfigVersionNotFound;
        }

        var nextVersionNumber = await storeConfigVersionRepository.GetNextVersionNumberAsync(
            command.TenantId,
            cancellationToken);

        var clonedDraft = StoreConfigVersion.CreateDraft(
            command.TenantId,
            nextVersionNumber,
            sourceVersion.ConfigJson);

        storeConfigVersionRepository.Add(clonedDraft);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return clonedDraft.ToStoreConfigVersionResponse();
    }
}
