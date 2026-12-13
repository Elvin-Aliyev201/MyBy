using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;
using HPS.Modules.Configuration.Application.Features.Configs.Common;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Configs.Commands.ValidateConfigVersion;

public sealed class ValidateConfigVersionCommandHandler(
    ITenantRepository tenantRepository,
    IStoreConfigVersionRepository storeConfigVersionRepository,
    ILayoutSlotRepository layoutSlotRepository,
    IStoreConfigSerializer storeConfigSerializer,
    IStoreConfigValidator storeConfigValidator,
    IConfigurationUnitOfWork unitOfWork,
    ICurrentUserContext currentUserContext)
    : ICommandHandler<ValidateConfigVersionCommand, StoreConfigVersionResponse>
{
    public async Task<Result<StoreConfigVersionResponse>> HandleAsync(
        ValidateConfigVersionCommand command,
        CancellationToken cancellationToken)
    {
        var tenantResult = await TenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantRepository,
            currentUserContext,
            command.TenantId,
            trackChanges: false,
            cancellationToken);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var version = await storeConfigVersionRepository.GetByTenantAndVersionIdAsync(
            command.TenantId,
            command.VersionId,
            cancellationToken);
        if (version is null)
        {
            return ConfigurationErrors.ConfigVersionNotFound;
        }

        var validationResult = await ConfigVersionValidationHelper.ValidateAndMarkAsync(
            tenantResult.Value.Id,
            version,
            storeConfigSerializer,
            storeConfigValidator,
            layoutSlotRepository,
            unitOfWork,
            saveOnSuccess: true,
            cancellationToken);

        if (validationResult.IsFailure)
        {
            return Result.Failure<StoreConfigVersionResponse>(validationResult.Errors);
        }

        return validationResult.Value.ToStoreConfigVersionResponse();
    }
}
