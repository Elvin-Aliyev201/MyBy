using HPS.Modules.Configuration.Domain.Entities;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface ILayoutSlotRepository
{
    Task<IReadOnlyList<LayoutSlot>> GetAllAsNoTrackingAsync(CancellationToken cancellationToken = default);
}
