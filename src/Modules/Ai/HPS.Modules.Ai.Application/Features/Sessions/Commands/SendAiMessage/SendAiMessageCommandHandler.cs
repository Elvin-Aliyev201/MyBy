using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Application.Features.Common;
using HPS.Modules.Ai.Domain.Enums;
using HPS.Modules.Ai.Domain.Errors;

namespace HPS.Modules.Ai.Application.Features.Sessions.Commands.SendAiMessage;

public sealed class SendAiMessageCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IAiBuildSessionRepository sessionRepository,
    IAiUnitOfWork unitOfWork,
    IAiEngineClient engineClient,
    IAiStoreApplier storeApplier,
    IAiGovernanceGuard governanceGuard,
    IStoreContextProvider storeContextProvider,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<SendAiMessageCommand, AiSendMessageResponse>
{
    private const string AnsweredStatus = "answered";
    private const string RefusedStatus = "refused";
    private const string ActionStatus = "action";
    private const string ApplyCurrentIntent = "apply_current";
    private const string ApplyNewStoreIntent = "apply_new_store";
    private const string FullBuildMode = "full_build";
    private const string PatchRefineMode = "patch_refine";
    private const int MaxRepairAttempts = 2;

    public async Task<Result<AiSendMessageResponse>> HandleAsync(
        SendAiMessageCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await AiTenantAuthorization.EnsureStudioManageAsync(
            command.TenantId,
            currentUserContext,
            tenantAccessService,
            cancellationToken);

        if (authResult.IsFailure)
        {
            return Result.Failure<AiSendMessageResponse>(authResult.Error);
        }

        var governanceResult = await governanceGuard.EnsureCanExecuteAsync(command.TenantId, cancellationToken);
        if (governanceResult.IsFailure)
        {
            return Result.Failure<AiSendMessageResponse>(governanceResult.Error);
        }

        var session = await sessionRepository.GetByIdWithDetailsAsync(
            command.TenantId,
            command.SessionId,
            cancellationToken);

        if (session is null)
        {
            return Result.Failure<AiSendMessageResponse>(AiErrors.SessionNotFound);
        }

        var now = dateTimeProvider.UtcNow;
        var history = session.Messages
            .OrderBy(m => m.CreatedAtUtc)
            .Select(m => new AiEngineConversationMessage(m.Role.ToString().ToLowerInvariant(), m.Content))
            .ToList();

        var userMessage = session.AddMessage(
            AiMessageRole.User,
            command.Prompt.Trim(),
            createdAtUtc: now);
        sessionRepository.AddMessage(userMessage);

        var currentActiveConfigJson = !string.IsNullOrWhiteSpace(session.LatestPlanJson)
            ? session.LatestPlanJson
            : await storeApplier.GetCurrentActiveConfigJsonAsync(command.TenantId, cancellationToken);

        var isPatchRefine = !string.IsNullOrWhiteSpace(currentActiveConfigJson);
        var mode = isPatchRefine ? AiExecutionMode.PatchRefine : AiExecutionMode.FullBuild;
        var modeWire = isPatchRefine ? PatchRefineMode : FullBuildMode;

        var storeContext = await storeContextProvider.GetSnapshotAsync(command.TenantId, cancellationToken);

        var planRequest = new AiEnginePlanRequest(
            command.TenantId,
            command.SessionId,
            command.Prompt.Trim(),
            modeWire,
            currentActiveConfigJson,
            command.PreferredLocale,
            history,
            storeContext);

        var planResult = await engineClient.GeneratePlanAsync(planRequest, cancellationToken);
        if (planResult.IsFailure)
        {
            var failureMessage = session.AddMessage(
                AiMessageRole.Assistant,
                FormatEngineErrorMessage(planResult.Error.Code, command.PreferredLocale),
                AiExecutionStatus.Failed,
                createdAtUtc: dateTimeProvider.UtcNow);
            sessionRepository.AddMessage(failureMessage);

            var failedRun = session.AddRun(
                mode,
                AiExecutionStatus.Failed,
                0,
                createdAtUtc: dateTimeProvider.UtcNow);
            sessionRepository.AddRun(failedRun);

            await unitOfWork.SaveChangesAsync(cancellationToken);
            return Result.Failure<AiSendMessageResponse>(planResult.Error);
        }

        var plan = planResult.Value;
        var totalTokens = plan.TokensUsed;
        var totalLatency = plan.LatencyMs;

        if (string.Equals(plan.Status, AnsweredStatus, StringComparison.OrdinalIgnoreCase))
        {
            var answeredMessage = session.AddMessage(
                AiMessageRole.Assistant,
                plan.AssistantMessage,
                AiExecutionStatus.Ready,
                tokensUsed: totalTokens,
                latencyMs: totalLatency,
                createdAtUtc: dateTimeProvider.UtcNow);
            sessionRepository.AddMessage(answeredMessage);

            var answeredRun = session.AddRun(
                mode,
                AiExecutionStatus.Ready,
                0,
                createdAtUtc: dateTimeProvider.UtcNow);
            sessionRepository.AddRun(answeredRun);

            await unitOfWork.SaveChangesAsync(cancellationToken);

            return Result.Success(new AiSendMessageResponse(
                session.Id,
                mode,
                AiExecutionStatus.Ready,
                0,
                userMessage.ToResponse(),
                answeredMessage.ToResponse(),
                session.LatestPlanJson,
                session.LatestCatalogBlueprintJson,
                session.LatestDiffSummaryJson));
        }

        if (string.Equals(plan.Status, ActionStatus, StringComparison.OrdinalIgnoreCase))
        {
            if (string.IsNullOrWhiteSpace(session.LatestPlanJson))
            {
                var missingPlanText = FormatMissingPlanMessage(command.PreferredLocale);
                var missingMessage = session.AddMessage(
                    AiMessageRole.Assistant,
                    missingPlanText,
                    AiExecutionStatus.Ready,
                    tokensUsed: totalTokens,
                    latencyMs: totalLatency,
                    createdAtUtc: dateTimeProvider.UtcNow);
                sessionRepository.AddMessage(missingMessage);
                await unitOfWork.SaveChangesAsync(cancellationToken);

                return Result.Success(new AiSendMessageResponse(
                    session.Id,
                    mode,
                    AiExecutionStatus.Ready,
                    0,
                    userMessage.ToResponse(),
                    missingMessage.ToResponse(),
                    session.LatestPlanJson,
                    session.LatestCatalogBlueprintJson,
                    session.LatestDiffSummaryJson));
            }

            var isNewStore = string.Equals(plan.Intent, ApplyNewStoreIntent, StringComparison.OrdinalIgnoreCase);
            var targetStoreName = isNewStore
                ? (string.IsNullOrWhiteSpace(plan.SuggestedStoreName) ? "New Store" : plan.SuggestedStoreName.Trim())
                : null;

            var actionApplyResult = await storeApplier.ApplyAsync(
                new AiApplyRequest(
                    command.TenantId,
                    session.LatestPlanJson,
                    session.LatestCatalogBlueprintJson,
                    Publish: true,
                    SeedDemoCatalog: true,
                    NewStoreName: targetStoreName),
                cancellationToken);

            if (actionApplyResult.IsFailure)
            {
                var failMsg = session.AddMessage(
                    AiMessageRole.Assistant,
                    FormatAutoApplyWarningSuffix(command.PreferredLocale).Trim(),
                    AiExecutionStatus.Failed,
                    tokensUsed: totalTokens,
                    latencyMs: totalLatency,
                    createdAtUtc: dateTimeProvider.UtcNow);
                sessionRepository.AddMessage(failMsg);
                await unitOfWork.SaveChangesAsync(cancellationToken);

                return Result.Success(new AiSendMessageResponse(
                    session.Id,
                    mode,
                    AiExecutionStatus.Failed,
                    0,
                    userMessage.ToResponse(),
                    failMsg.ToResponse(),
                    session.LatestPlanJson,
                    session.LatestCatalogBlueprintJson,
                    session.LatestDiffSummaryJson));
            }

            var actionApplied = actionApplyResult.Value;
            var actionResponse = new AiApplyPlanResponse(
                session.Id,
                actionApplied.ConfigVersionId,
                actionApplied.VersionNumber,
                actionApplied.Published,
                actionApplied.CreatedCategoriesCount,
                actionApplied.CreatedBrandsCount,
                actionApplied.CreatedProductsCount,
                actionApplied.Warnings,
                actionApplied.AppliedTenantId,
                actionApplied.AppliedStoreSlug);

            session.MarkApplied(actionApplied.ConfigVersionId);
            var actionReplyText = FormatActionAppliedMessage(
                command.PreferredLocale,
                isNewStore,
                targetStoreName,
                actionApplied.VersionNumber,
                actionApplied.CreatedCategoriesCount,
                actionApplied.CreatedBrandsCount,
                actionApplied.CreatedProductsCount);

            var actionAssistantMessage = session.AddMessage(
                AiMessageRole.Assistant,
                actionReplyText,
                AiExecutionStatus.Applied,
                tokensUsed: totalTokens,
                latencyMs: totalLatency,
                createdAtUtc: dateTimeProvider.UtcNow);
            sessionRepository.AddMessage(actionAssistantMessage);

            var actionRun = session.AddRun(
                mode,
                AiExecutionStatus.Applied,
                0,
                actionApplied.ConfigVersionId,
                actionApplied.CreatedCategoriesCount,
                actionApplied.CreatedBrandsCount,
                actionApplied.CreatedProductsCount,
                createdAtUtc: dateTimeProvider.UtcNow);
            sessionRepository.AddRun(actionRun);

            await unitOfWork.SaveChangesAsync(cancellationToken);

            return Result.Success(new AiSendMessageResponse(
                session.Id,
                mode,
                AiExecutionStatus.Applied,
                0,
                userMessage.ToResponse(),
                actionAssistantMessage.ToResponse(),
                session.LatestPlanJson,
                session.LatestCatalogBlueprintJson,
                session.LatestDiffSummaryJson,
                actionResponse));
        }

        if (string.Equals(plan.Status, RefusedStatus, StringComparison.OrdinalIgnoreCase))
        {
            var refusalContent = string.IsNullOrWhiteSpace(plan.AssistantMessage)
                ? (plan.RefusalReason ?? "The request cannot be fulfilled safely.")
                : plan.AssistantMessage;

            var refusalMessage = session.AddMessage(
                AiMessageRole.Assistant,
                refusalContent,
                AiExecutionStatus.Refused,
                tokensUsed: totalTokens,
                latencyMs: totalLatency,
                createdAtUtc: dateTimeProvider.UtcNow);
            sessionRepository.AddMessage(refusalMessage);

            var refusedRun = session.AddRun(
                mode,
                AiExecutionStatus.Refused,
                0,
                createdAtUtc: dateTimeProvider.UtcNow);
            sessionRepository.AddRun(refusedRun);

            await unitOfWork.SaveChangesAsync(cancellationToken);

            return Result.Success(new AiSendMessageResponse(
                session.Id,
                mode,
                AiExecutionStatus.Refused,
                0,
                userMessage.ToResponse(),
                refusalMessage.ToResponse(),
                session.LatestPlanJson,
                session.LatestCatalogBlueprintJson,
                session.LatestDiffSummaryJson));
        }

        if (string.IsNullOrWhiteSpace(plan.ConfigJson))
        {
            var invalidMessage = session.AddMessage(
                AiMessageRole.Assistant,
                FormatEngineErrorMessage(AiErrors.EngineInvalidResponse.Code, command.PreferredLocale),
                AiExecutionStatus.Failed,
                tokensUsed: totalTokens,
                latencyMs: totalLatency,
                createdAtUtc: dateTimeProvider.UtcNow);
            sessionRepository.AddMessage(invalidMessage);

            var invalidRun = session.AddRun(
                mode,
                AiExecutionStatus.Failed,
                0,
                createdAtUtc: dateTimeProvider.UtcNow);
            sessionRepository.AddRun(invalidRun);

            await unitOfWork.SaveChangesAsync(cancellationToken);
            return Result.Failure<AiSendMessageResponse>(AiErrors.EngineInvalidResponse);
        }

        var candidateConfigJson = plan.ConfigJson;
        var diffSummaryJson = plan.DiffSummaryJson;
        var assistantText = plan.AssistantMessage;
        var validation = await storeApplier.ValidateConfigJsonAsync(
            command.TenantId,
            candidateConfigJson,
            cancellationToken);

        var repairAttempts = 0;
        while (!validation.IsValid && repairAttempts < MaxRepairAttempts)
        {
            repairAttempts++;

            var repairRequest = new AiEngineRepairRequest(
                command.TenantId,
                command.SessionId,
                command.Prompt.Trim(),
                candidateConfigJson,
                validation.Errors,
                repairAttempts,
                command.PreferredLocale);

            var repairResult = await engineClient.RepairPlanAsync(repairRequest, cancellationToken);
            if (repairResult.IsFailure || string.IsNullOrWhiteSpace(repairResult.Value.ConfigJson))
            {
                continue;
            }

            var repair = repairResult.Value;
            candidateConfigJson = repair.ConfigJson;
            diffSummaryJson = repair.DiffSummaryJson ?? diffSummaryJson;
            if (string.IsNullOrWhiteSpace(assistantText) && !string.IsNullOrWhiteSpace(repair.AssistantMessage))
            {
                assistantText = repair.AssistantMessage;
            }

            if (repair.TokensUsed.HasValue)
            {
                totalTokens = (totalTokens ?? 0) + repair.TokensUsed.Value;
            }

            if (repair.LatencyMs.HasValue)
            {
                totalLatency = (totalLatency ?? 0) + repair.LatencyMs.Value;
            }

            validation = await storeApplier.ValidateConfigJsonAsync(
                command.TenantId,
                candidateConfigJson,
                cancellationToken);
        }

        if (!validation.IsValid)
        {
            var failureText = FormatRepairFailureMessage(command.PreferredLocale);
            var failedValidationMessage = session.AddMessage(
                AiMessageRole.Assistant,
                failureText,
                AiExecutionStatus.Failed,
                validation.SerializedErrorsJson,
                totalTokens,
                totalLatency,
                dateTimeProvider.UtcNow);
            sessionRepository.AddMessage(failedValidationMessage);

            var failedValidationRun = session.AddRun(
                mode,
                AiExecutionStatus.Failed,
                repairAttempts,
                createdAtUtc: dateTimeProvider.UtcNow);
            sessionRepository.AddRun(failedValidationRun);

            await unitOfWork.SaveChangesAsync(cancellationToken);

            return Result.Success(new AiSendMessageResponse(
                session.Id,
                mode,
                AiExecutionStatus.Failed,
                repairAttempts,
                userMessage.ToResponse(),
                failedValidationMessage.ToResponse(),
                session.LatestPlanJson,
                session.LatestCatalogBlueprintJson,
                session.LatestDiffSummaryJson));
        }

        session.UpdateLatestPlan(candidateConfigJson, plan.CatalogBlueprintJson, diffSummaryJson);

        AiApplyPlanResponse? autoApplied = null;
        if (string.Equals(plan.Intent, "store_build", StringComparison.OrdinalIgnoreCase) &&
            !string.IsNullOrWhiteSpace(plan.SuggestedStoreName))
        {
            var autoApplyResult = await storeApplier.ApplyAsync(
                new AiApplyRequest(
                    command.TenantId,
                    candidateConfigJson,
                    plan.CatalogBlueprintJson,
                    Publish: true,
                    SeedDemoCatalog: true,
                    NewStoreName: plan.SuggestedStoreName.Trim()),
                cancellationToken);

            if (autoApplyResult.IsSuccess)
            {
                var applied = autoApplyResult.Value;
                autoApplied = new AiApplyPlanResponse(
                    session.Id,
                    applied.ConfigVersionId,
                    applied.VersionNumber,
                    applied.Published,
                    applied.CreatedCategoriesCount,
                    applied.CreatedBrandsCount,
                    applied.CreatedProductsCount,
                    applied.Warnings,
                    applied.AppliedTenantId,
                    applied.AppliedStoreSlug);

                session.MarkApplied(applied.ConfigVersionId);
                var suffix = FormatAutoApplySuffix(
                    command.PreferredLocale,
                    plan.SuggestedStoreName.Trim(),
                    applied.CreatedCategoriesCount,
                    applied.CreatedBrandsCount,
                    applied.CreatedProductsCount);
                assistantText = string.IsNullOrWhiteSpace(assistantText) ? suffix.Trim() : assistantText + suffix;
            }
            else
            {
                var warnSuffix = FormatAutoApplyWarningSuffix(command.PreferredLocale);
                assistantText = string.IsNullOrWhiteSpace(assistantText) ? warnSuffix.Trim() : assistantText + warnSuffix;
            }
        }

        var finalStatus = autoApplied is not null ? AiExecutionStatus.Applied : AiExecutionStatus.Ready;
        var assistantMessage = session.AddMessage(
            AiMessageRole.Assistant,
            string.IsNullOrWhiteSpace(assistantText)
                ? "Your store configuration plan is ready to review and apply."
                : assistantText,
            finalStatus,
            tokensUsed: totalTokens,
            latencyMs: totalLatency,
            createdAtUtc: dateTimeProvider.UtcNow);
        sessionRepository.AddMessage(assistantMessage);

        var readyRun = session.AddRun(
            mode,
            finalStatus,
            repairAttempts,
            autoApplied?.ConfigVersionId,
            autoApplied?.CreatedCategoriesCount ?? 0,
            autoApplied?.CreatedBrandsCount ?? 0,
            autoApplied?.CreatedProductsCount ?? 0,
            createdAtUtc: dateTimeProvider.UtcNow);
        sessionRepository.AddRun(readyRun);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success(new AiSendMessageResponse(
            session.Id,
            mode,
            finalStatus,
            repairAttempts,
            userMessage.ToResponse(),
            assistantMessage.ToResponse(),
            session.LatestPlanJson,
            session.LatestCatalogBlueprintJson,
            session.LatestDiffSummaryJson,
            autoApplied));
    }

    private static string FormatEngineErrorMessage(string errorCode, string? preferredLocale)
    {
        var locale = (preferredLocale ?? "en").Trim().ToLowerInvariant();
        if (locale.StartsWith("az", StringComparison.Ordinal))
        {
            return errorCode switch
            {
                "Ai.RateLimited" => "Hazırda sorğu limiti dolub. Bir neçə saniyə sonra yenidən cəhd edin.",
                "Ai.Overloaded" => "AI köməkçisi hazırda yüklüdür. Zəhmət olmasa bir qədər sonra yenidən cəhd edin.",
                "Ai.EngineInvalidResponse" => "Cavab düzgün formatda alınmadı. Zəhmət olmasa sorğunuzu bir daha göndərin.",
                "Ai.Disabled" => "AI funksiyaları hazırda platforma administratoru tərəfindən deaktiv edilib.",
                "Ai.DailyQuotaExceeded" => "Bu mağaza üçün gündəlik AI sorğu limiti bitib.",
                _ => "AI köməkçisi ilə əlaqə hazırda mümkün deyil. Zəhmət olmasa bir az sonra yenidən cəhd edin."
            };
        }

        if (locale.StartsWith("ru", StringComparison.Ordinal))
        {
            return errorCode switch
            {
                "Ai.RateLimited" => "Сейчас достигнут лимит запросов. Повторите попытку через несколько секунд.",
                "Ai.Overloaded" => "AI-помощник временно перегружен. Пожалуйста, попробуйте чуть позже.",
                "Ai.EngineInvalidResponse" => "Не удалось корректно обработать ответ. Пожалуйста, повторите запрос.",
                "Ai.Disabled" => "Функции AI временно отключены администратором платформы.",
                "Ai.DailyQuotaExceeded" => "Дневной лимит AI-запросов для этого магазина исчерпан.",
                _ => "AI-помощник временно недоступен. Пожалуйста, попробуйте позже."
            };
        }

        return errorCode switch
        {
            "Ai.RateLimited" => "Too many requests right now. Please try again in a few seconds.",
            "Ai.Overloaded" => "The AI assistant is temporarily overloaded. Please try again shortly.",
            "Ai.EngineInvalidResponse" => "The response could not be processed properly. Please try your request again.",
            "Ai.Disabled" => "AI features are currently disabled by the platform administrator.",
            "Ai.DailyQuotaExceeded" => "The daily AI request quota for this store has been reached.",
            _ => "The AI assistant is temporarily unavailable. Please try again shortly."
        };
    }

    private static string FormatRepairFailureMessage(string? preferredLocale)
    {
        var locale = (preferredLocale ?? "en").Trim().ToLowerInvariant();
        if (locale.StartsWith("az", StringComparison.Ordinal))
        {
            return "Mağaza planını avtomatik düzəlişlərdən sonra yoxlamadan keçirmək mümkün olmadı. İstəyinizi daha konkret yazıb yenidən cəhd edin.";
        }

        if (locale.StartsWith("ru", StringComparison.Ordinal))
        {
            return "Не удалось пройти проверку плана магазина после автоматических исправлений. Попробуйте уточнить запрос и повторить попытку.";
        }

        return AiErrors.ValidationFailedAfterRepair.Description;
    }

    private static string FormatAutoApplySuffix(
        string? preferredLocale,
        string storeName,
        int categoriesCount,
        int brandsCount,
        int productsCount)
    {
        var locale = (preferredLocale ?? "en").Trim().ToLowerInvariant();
        if (locale.StartsWith("az", StringComparison.Ordinal))
        {
            return $"\n\n✅ \"{storeName}\" yaradıldı və yayımlandı ({categoriesCount} kateqoriya, {brandsCount} brend, {productsCount} məhsul).";
        }

        if (locale.StartsWith("ru", StringComparison.Ordinal))
        {
            return $"\n\n✅ «{storeName}» создан и опубликован ({categoriesCount} кат., {brandsCount} брендов, {productsCount} товаров).";
        }

        return $"\n\n✅ \"{storeName}\" was created and published ({categoriesCount} categories, {brandsCount} brands, {productsCount} products).";
    }

    private static string FormatAutoApplyWarningSuffix(string? preferredLocale)
    {
        var locale = (preferredLocale ?? "en").Trim().ToLowerInvariant();
        if (locale.StartsWith("az", StringComparison.Ordinal))
        {
            return "\n\nPlan hazırdır, lakin avtomatik yaratma zamanı xəta baş verdi. Zəhmət olmasa 'Yeni mağaza yarat və Yayımla' və ya 'Cari mağazaya tətbiq et' düyməsini sıxın.";
        }

        if (locale.StartsWith("ru", StringComparison.Ordinal))
        {
            return "\n\nПлан готов, но автоматическое создание не завершилось. Нажмите «Создать магазин и опубликовать» или «Применить к текущему».";
        }

        return "\n\nThe plan is ready, but automatic creation could not finish. Please click 'Create Store & Publish' or 'Apply to current store'.";
    }

    private static string FormatMissingPlanMessage(string? preferredLocale)
    {
        var locale = (preferredLocale ?? "en").Trim().ToLowerInvariant();
        if (locale.StartsWith("az", StringComparison.Ordinal))
        {
            return "Hələ tətbiq ediləcək mağaza planı yoxdur. Əvvəlcə qurmaq istədiyiniz mağazanı təsvir edin.";
        }

        if (locale.StartsWith("ru", StringComparison.Ordinal))
        {
            return "Пока нет готового плана магазина для применения. Сначала опишите магазин, который хотите создать.";
        }

        return "There is no store plan ready to apply yet. Describe the store you would like to build first.";
    }

    private static string FormatActionAppliedMessage(
        string? preferredLocale,
        bool isNewStore,
        string? storeName,
        int versionNumber,
        int categoriesCount,
        int brandsCount,
        int productsCount)
    {
        var locale = (preferredLocale ?? "en").Trim().ToLowerInvariant();
        if (locale.StartsWith("az", StringComparison.Ordinal))
        {
            return isNewStore
                ? $"✅ \"{storeName}\" yeni mağaza kimi yaradıldı və yayımlandı ({categoriesCount} kateqoriya, {brandsCount} brend, {productsCount} məhsul)."
                : $"✅ Plan cari mağazaya tətbiq edildi və yayımlandı (v{versionNumber} · {categoriesCount} kateqoriya, {brandsCount} brend, {productsCount} məhsul).";
        }

        if (locale.StartsWith("ru", StringComparison.Ordinal))
        {
            return isNewStore
                ? $"✅ «{storeName}» создан как новый магазин и опубликован ({categoriesCount} кат., {brandsCount} брендов, {productsCount} товаров)."
                : $"✅ План применён и опубликован в текущем магазине (v{versionNumber} · {categoriesCount} кат., {brandsCount} брендов, {productsCount} товаров).";
        }

        return isNewStore
            ? $"✅ \"{storeName}\" was created as a new store and published ({categoriesCount} categories, {brandsCount} brands, {productsCount} products)."
            : $"✅ Plan applied and published to the current store (v{versionNumber} · {categoriesCount} categories, {brandsCount} brands, {productsCount} products).";
    }
}
