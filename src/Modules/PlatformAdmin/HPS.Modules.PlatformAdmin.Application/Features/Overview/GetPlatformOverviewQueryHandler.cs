using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.PlatformAdmin.Application.Abstractions;
using HPS.Modules.PlatformAdmin.Application.Contracts;

namespace HPS.Modules.PlatformAdmin.Application.Features.Overview;

internal sealed class GetPlatformOverviewQueryHandler(IPlatformReadService readService)
    : IQueryHandler<GetPlatformOverviewQuery, PlatformOverviewResponse>
{
    public Task<Result<PlatformOverviewResponse>> HandleAsync(
        GetPlatformOverviewQuery request,
        CancellationToken cancellationToken) =>
        readService.GetOverviewAsync(request.Days, cancellationToken);
}
