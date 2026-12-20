using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Application.Features.Common;
using HPS.Modules.Ai.Domain.Errors;

namespace HPS.Modules.Ai.Application.Features.Sessions.Queries.GetAiSessionDetail;

public sealed class GetAiSessionDetailQueryHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IAiBuildSessionRepository sessionRepository)
    : IQueryHandler<GetAiSessionDetailQuery, AiSessionDetailResponse>
{
    public async Task<Result<AiSessionDetailResponse>> HandleAsync(
        GetAiSessionDetailQuery query,
        CancellationToken cancellationToken)
    {
        var authResult = await AiTenantAuthorization.EnsureStudioManageAsync(
            query.TenantId,
            currentUserContext,
            tenantAccessService,
            cancellationToken);

        if (authResult.IsFailure)
        {
            return Result.Failure<AiSessionDetailResponse>(authResult.Error);
        }

        var session = await sessionRepository.GetByIdWithDetailsAsNoTrackingAsync(
            query.TenantId,
            query.SessionId,
            cancellationToken);

        if (session is null)
        {
            return Result.Failure<AiSessionDetailResponse>(AiErrors.SessionNotFound);
        }

        return Result.Success(session.ToDetailResponse());
    }
}
