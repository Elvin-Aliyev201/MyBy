using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.PlatformAdmin.Application.Contracts;

namespace HPS.Modules.PlatformAdmin.Application.Features.Health.Queries.GetPlatformPing;

internal sealed class GetPlatformPingQueryHandler(
    ICurrentUserContext currentUserContext,
    IDateTimeProvider dateTimeProvider)
    : IQueryHandler<GetPlatformPingQuery, PlatformPingResponse>
{
    private const string OkStatus = "ok";
    private const string ModuleName = "PlatformAdmin";

    public Task<Result<PlatformPingResponse>> HandleAsync(
        GetPlatformPingQuery request,
        CancellationToken cancellationToken)
    {
        var response = new PlatformPingResponse(
            OkStatus,
            ModuleName,
            currentUserContext.UserId,
            currentUserContext.Email,
            dateTimeProvider.UtcNow);

        return Task.FromResult(Result.Success(response));
    }
}
