using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Configs.Common;

internal static class ConfigVersionValidationHelper
{
    public static async Task<Result<StoreConfigVersion>> ValidateAndMarkAsync(
        Guid tenantId,
        StoreConfigVersion version,
        IStoreConfigSerializer serializer,
        IStoreConfigValidator validator,
        ILayoutSlotRepository layoutSlotRepository,
        IConfigurationUnitOfWork unitOfWork,
        bool saveOnSuccess,
        CancellationToken cancellationToken)
    {
        if (!version.IsEditable)
        {
            return ConfigurationErrors.ConfigVersionNotEditable;
        }

        var deserializeResult = serializer.Deserialize(version.ConfigJson);
        if (deserializeResult.IsFailure)
        {
            IReadOnlyList<Error> jsonErrors = [ConfigurationErrors.InvalidConfigJson];
            var markInvalidResult = version.MarkInvalid(serializer.SerializeErrors(jsonErrors));
            if (markInvalidResult.IsFailure)
            {
                return markInvalidResult.Error;
            }

            await unitOfWork.SaveChangesAsync(cancellationToken);
            return Result.Failure<StoreConfigVersion>(jsonErrors);
        }

        var layoutSlots = await layoutSlotRepository.GetAllAsNoTrackingAsync(cancellationToken);
        var validationErrors = validator.Validate(tenantId, deserializeResult.Value, layoutSlots);

        if (validationErrors.Count > 0)
        {
            var markInvalidResult = version.MarkInvalid(serializer.SerializeErrors(validationErrors));
            if (markInvalidResult.IsFailure)
            {
                return markInvalidResult.Error;
            }

            await unitOfWork.SaveChangesAsync(cancellationToken);
            return Result.Failure<StoreConfigVersion>(validationErrors);
        }

        var markValidatedResult = version.MarkValidated();
        if (markValidatedResult.IsFailure)
        {
            return markValidatedResult.Error;
        }

        if (saveOnSuccess)
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
        }

        return version;
    }
}
