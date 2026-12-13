using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.LayoutSlots.Queries.GetLayoutSlots;

public sealed class GetLayoutSlotsQueryHandler(ILayoutSlotRepository layoutSlotRepository)
    : IQueryHandler<GetLayoutSlotsQuery, IReadOnlyList<LayoutSlotResponse>>
{
    public async Task<Result<IReadOnlyList<LayoutSlotResponse>>> HandleAsync(
        GetLayoutSlotsQuery query,
        CancellationToken cancellationToken)
    {
        var slots = await layoutSlotRepository.GetAllAsNoTrackingAsync(cancellationToken);

        IReadOnlyList<LayoutSlotResponse> response = slots
            .Select(s => new LayoutSlotResponse(
                s.SlotKey,
                s.DisplayName,
                s.GetAllowedWidgetTypes(),
                s.MaxWidgets,
                s.LayoutOrientation,
                s.ResponsiveBehavior))
            .ToList();

        return Result.Success(response);
    }
}
