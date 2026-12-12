using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Domain.Models;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface IStoreConfigValidator
{
    IReadOnlyList<Error> Validate(StoreConfigDocument document, IReadOnlyList<LayoutSlot> layoutSlots);
}
