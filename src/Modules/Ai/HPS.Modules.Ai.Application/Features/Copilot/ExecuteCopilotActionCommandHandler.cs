using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Application.Features.Common;

namespace HPS.Modules.Ai.Application.Features.Copilot;

public sealed class ExecuteCopilotActionCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IAiCopilotExecutor copilotExecutor)
    : ICommandHandler<ExecuteCopilotActionCommand, ExecuteCopilotActionResponse>
{
    public async Task<Result<ExecuteCopilotActionResponse>> HandleAsync(
        ExecuteCopilotActionCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await AiTenantAuthorization.EnsureStudioOrAnalyticsAsync(
            command.TenantId,
            currentUserContext,
            tenantAccessService,
            cancellationToken);

        if (authResult.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(authResult.Error);
        }

        return await copilotExecutor.ExecuteAsync(
            command.TenantId,
            command.ActionType,
            command.Payload,
            cancellationToken);
    }
}
