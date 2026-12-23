using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.PlatformAdmin.Domain.Entities;

namespace HPS.Modules.PlatformAdmin.Application.Abstractions;

public interface IPlatformSettingRepository : IRepository<PlatformSetting>
{
    Task<PlatformSetting?> GetByKeyAsync(string key, CancellationToken cancellationToken = default);
}
