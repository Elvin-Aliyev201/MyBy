using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Application.Features.Common;

namespace HPS.Modules.Ai.Application.Features.CatalogEnrich;

public sealed class EnrichProductCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IAiGovernanceGuard governanceGuard,
    IAiEngineClient engineClient)
    : ICommandHandler<EnrichProductCommand, EnrichProductResponse>
{
    public async Task<Result<EnrichProductResponse>> HandleAsync(
        EnrichProductCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await AiTenantAuthorization.EnsureCatalogManageAsync(
            command.TenantId,
            currentUserContext,
            tenantAccessService,
            cancellationToken);

        if (authResult.IsFailure)
        {
            return Result.Failure<EnrichProductResponse>(authResult.Error);
        }

        var governanceResult = await governanceGuard.EnsureCanExecuteAsync(command.TenantId, cancellationToken);
        if (governanceResult.IsFailure)
        {
            return Result.Failure<EnrichProductResponse>(governanceResult.Error);
        }

        var request = new AiEngineEnrichProductRequest(
            command.TenantId,
            command.Title.Trim(),
            command.CategoryName?.Trim(),
            command.Sku?.Trim(),
            command.Price,
            command.PreferredLocale,
            command.Attributes);

        var enrichResult = await engineClient.EnrichProductAsync(request, cancellationToken);
        if (enrichResult.IsFailure)
        {
            return Result.Failure<EnrichProductResponse>(enrichResult.Error);
        }

        var payload = enrichResult.Value;
        return Result.Success(new EnrichProductResponse(
            payload.Description,
            payload.SeoSlug,
            payload.Highlights,
            payload.SuggestedAttributes,
            payload.TokensUsed,
            payload.LatencyMs));
    }
}
