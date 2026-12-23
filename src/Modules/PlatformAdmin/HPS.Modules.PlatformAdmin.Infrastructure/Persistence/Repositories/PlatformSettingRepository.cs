using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.PlatformAdmin.Application.Abstractions;
using HPS.Modules.PlatformAdmin.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.PlatformAdmin.Infrastructure.Persistence.Repositories;

internal sealed class PlatformSettingRepository(PlatformAdminDbContext dbContext)
    : EfRepository<PlatformSetting, PlatformAdminDbContext>(dbContext), IPlatformSettingRepository
{
    public async Task<PlatformSetting?> GetByKeyAsync(string key, CancellationToken cancellationToken = default)
    {
        var normalized = key.Trim().ToLowerInvariant();
        return await DbContext.Settings
            .FirstOrDefaultAsync(x => x.Key == normalized, cancellationToken);
    }
}
