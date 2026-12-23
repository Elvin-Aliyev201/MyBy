using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Application.Features.Common;
using HPS.Modules.Ai.Domain.Entities;

namespace HPS.Modules.Ai.Application.Features.Sessions.Commands.CreateAiSession;

public sealed class CreateAiSessionCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IAiBuildSessionRepository sessionRepository,
    IAiUnitOfWork unitOfWork)
    : ICommandHandler<CreateAiSessionCommand, AiSessionSummaryResponse>
{
    public async Task<Result<AiSessionSummaryResponse>> HandleAsync(
        CreateAiSessionCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await AiTenantAuthorization.EnsureStudioManageAsync(
            command.TenantId,
            currentUserContext,
            tenantAccessService,
            cancellationToken);

        if (authResult.IsFailure)
        {
            return Result.Failure<AiSessionSummaryResponse>(authResult.Error);
        }

        var session = AiBuildSession.Create(command.TenantId, authResult.Value, command.Title);
        sessionRepository.Add(session);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success(session.ToSummaryResponse());
    }
}
