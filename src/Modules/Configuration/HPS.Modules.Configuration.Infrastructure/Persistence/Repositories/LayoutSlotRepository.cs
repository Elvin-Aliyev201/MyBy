using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Repositories;

internal sealed class LayoutSlotRepository(ConfigurationDbContext dbContext) : ILayoutSlotRepository
{
    public async Task<IReadOnlyList<LayoutSlot>> GetAllAsNoTrackingAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.LayoutSlots
            .AsNoTracking()
            .OrderBy(s => s.SlotKey)
            .ToListAsync(cancellationToken);
    }
}
