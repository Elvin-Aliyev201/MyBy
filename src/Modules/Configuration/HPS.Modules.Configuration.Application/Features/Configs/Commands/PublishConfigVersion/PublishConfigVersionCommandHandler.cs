using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Application.Features.Configs.Common;
using HPS.Modules.Configuration.Domain.Enums;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.PublishConfigVersion;

public sealed class PublishConfigVersionCommandHandler(
    ITenantRepository tenantRepository,
    IStoreConfigVersionRepository storeConfigVersionRepository,
    ILayoutSlotRepository layoutSlotRepository,
    IStoreConfigSerializer storeConfigSerializer,
    IStoreConfigValidator storeConfigValidator,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<PublishConfigVersionCommand, StoreConfigVersionResponse>
{
    public async Task<Result<StoreConfigVersionResponse>> HandleAsync(
        PublishConfigVersionCommand command,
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

        var target = await storeConfigVersionRepository.GetByTenantAndVersionIdAsync(
            command.TenantId,
            command.VersionId,
            cancellationToken);
        if (target is null)
        {
            return ConfigurationErrors.ConfigVersionNotFound;
        }

        if (target.Status == ConfigVersionStatus.Draft)
        {
            var validationResult = await ConfigVersionValidationHelper.ValidateAndMarkAsync(
                target,
                storeConfigSerializer,
                storeConfigValidator,
                layoutSlotRepository,
                unitOfWork,
                saveOnSuccess: false,
                cancellationToken);
            if (validationResult.IsFailure)
            {
                return Result.Failure<StoreConfigVersionResponse>(validationResult.Errors);
            }
        }
        else if (target.Status != ConfigVersionStatus.Validated)
        {
            return ConfigurationErrors.ConfigVersionNotValidated;
        }

        var currentPublished = await storeConfigVersionRepository.GetPublishedByTenantAsync(
            command.TenantId,
            cancellationToken);
        if (currentPublished is not null && currentPublished.Id != target.Id)
        {
            currentPublished.Archive();
        }

        var publishResult = target.Publish(dateTimeProvider.UtcNow);
        if (publishResult.IsFailure)
        {
            return publishResult.Error;
        }

        tenant.ActivateConfigVersion(target.Id);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return target.ToStoreConfigVersionResponse();
    }
}
