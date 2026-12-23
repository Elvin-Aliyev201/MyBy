using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.PlatformAdmin.Domain.Entities;

namespace HPS.Modules.PlatformAdmin.Application.Abstractions;

public interface IPlatformAuditLogRepository : IRepository<PlatformAuditLog>
{
}
