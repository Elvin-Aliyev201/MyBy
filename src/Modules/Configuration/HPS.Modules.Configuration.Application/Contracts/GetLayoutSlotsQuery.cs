using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record GetLayoutSlotsQuery : IQuery<IReadOnlyList<LayoutSlotResponse>>;
