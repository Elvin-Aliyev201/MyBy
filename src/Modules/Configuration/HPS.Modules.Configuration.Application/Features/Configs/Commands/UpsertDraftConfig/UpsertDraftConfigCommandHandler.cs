using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.UpsertDraftConfig;

public sealed class UpsertDraftConfigCommandHandler(
    ITenantRepository tenantRepository,
    ITenantAccessService tenantAccessService,
    IStoreConfigVersionRepository storeConfigVersionRepository,
    IStoreConfigSerializer storeConfigSerializer,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext)
    : ICommandHandler<UpsertDraftConfigCommand, StoreConfigVersionResponse>
{
    public async Task<Result<StoreConfigVersionResponse>> HandleAsync(
        UpsertDraftConfigCommand command,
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

        var deserializeResult = storeConfigSerializer.Deserialize(command.ConfigJson);
        if (deserializeResult.IsFailure)
        {
            return ConfigurationErrors.InvalidConfigJson;
        }

        var existingDraft = await storeConfigVersionRepository.GetLatestDraftByTenantAsync(
            command.TenantId,
            cancellationToken);

        if (existingDraft is not null && existingDraft.IsEditable)
        {
            var updateResult = existingDraft.UpdateDraft(command.ConfigJson);
            if (updateResult.IsFailure)
            {
                return updateResult.Error;
            }

            await unitOfWork.SaveChangesAsync(cancellationToken);
            return existingDraft.ToStoreConfigVersionResponse();
        }

        var nextVersionNumber = await storeConfigVersionRepository.GetNextVersionNumberAsync(
            command.TenantId,
            cancellationToken);
        var newDraft = StoreConfigVersion.CreateDraft(
            command.TenantId,
            nextVersionNumber,
            command.ConfigJson);

        storeConfigVersionRepository.Add(newDraft);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return newDraft.ToStoreConfigVersionResponse();
    }
}
