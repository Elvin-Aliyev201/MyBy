using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Application.Features.Common;

namespace HPS.Modules.Ai.Application.Features.Sessions.Queries.GetAiSessions;

public sealed class GetAiSessionsQueryHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IAiBuildSessionRepository sessionRepository)
    : IQueryHandler<GetAiSessionsQuery, IReadOnlyList<AiSessionSummaryResponse>>
{
    public async Task<Result<IReadOnlyList<AiSessionSummaryResponse>>> HandleAsync(
        GetAiSessionsQuery query,
        CancellationToken cancellationToken)
    {
        var authResult = await AiTenantAuthorization.EnsureStudioManageAsync(
            query.TenantId,
            currentUserContext,
            tenantAccessService,
            cancellationToken);

        if (authResult.IsFailure)
        {
            return Result.Failure<IReadOnlyList<AiSessionSummaryResponse>>(authResult.Error);
        }

        var summaries = await sessionRepository.GetSummariesAsNoTrackingAsync(query.TenantId, cancellationToken);
        return Result.Success(summaries);
    }
}
