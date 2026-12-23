using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Application.Features.Common;
using HPS.Modules.Ai.Domain.Enums;
using HPS.Modules.Ai.Domain.Errors;

namespace HPS.Modules.Ai.Application.Features.Sessions.Commands.ApplyAiPlan;

public sealed class ApplyAiPlanCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IAiBuildSessionRepository sessionRepository,
    IAiUnitOfWork unitOfWork,
    IAiStoreApplier storeApplier,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<ApplyAiPlanCommand, AiApplyPlanResponse>
{
    public async Task<Result<AiApplyPlanResponse>> HandleAsync(
        ApplyAiPlanCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await AiTenantAuthorization.EnsureStudioManageAsync(
            command.TenantId,
            currentUserContext,
            tenantAccessService,
            cancellationToken);

        if (authResult.IsFailure)
        {
            return Result.Failure<AiApplyPlanResponse>(authResult.Error);
        }

        var session = await sessionRepository.GetByIdWithDetailsAsync(
            command.TenantId,
            command.SessionId,
            cancellationToken);

        if (session is null)
        {
            return Result.Failure<AiApplyPlanResponse>(AiErrors.SessionNotFound);
        }

        if (string.IsNullOrWhiteSpace(session.LatestPlanJson))
        {
            return Result.Failure<AiApplyPlanResponse>(AiErrors.PlanNotReady);
        }

        var applyResult = await storeApplier.ApplyAsync(
            new AiApplyRequest(
                command.TenantId,
                session.LatestPlanJson,
                session.LatestCatalogBlueprintJson,
                command.Publish,
                command.SeedDemoCatalog,
                command.NewStoreName),
            cancellationToken);

        if (applyResult.IsFailure)
        {
            return Result.Failure<AiApplyPlanResponse>(applyResult.Error);
        }

        var applied = applyResult.Value;
        var mode = session.Runs
            .OrderByDescending(r => r.CreatedAtUtc)
            .Select(r => r.Mode)
            .FirstOrDefault();
        if (mode == 0)
        {
            mode = AiExecutionMode.FullBuild;
        }

        session.MarkApplied(applied.ConfigVersionId);
        var run = session.AddRun(
            mode,
            AiExecutionStatus.Applied,
            0,
            applied.ConfigVersionId,
            applied.CreatedCategoriesCount,
            applied.CreatedBrandsCount,
            applied.CreatedProductsCount,
            dateTimeProvider.UtcNow);
        sessionRepository.AddRun(run);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success(new AiApplyPlanResponse(
            session.Id,
            applied.ConfigVersionId,
            applied.VersionNumber,
            applied.Published,
            applied.CreatedCategoriesCount,
            applied.CreatedBrandsCount,
            applied.CreatedProductsCount,
            applied.Warnings,
            applied.AppliedTenantId,
            applied.AppliedStoreSlug));
    }
}
