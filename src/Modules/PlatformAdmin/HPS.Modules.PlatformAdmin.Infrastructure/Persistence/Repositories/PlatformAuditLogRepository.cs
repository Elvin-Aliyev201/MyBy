using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.PlatformAdmin.Application.Abstractions;
using HPS.Modules.PlatformAdmin.Domain.Entities;

namespace HPS.Modules.PlatformAdmin.Infrastructure.Persistence.Repositories;

internal sealed class PlatformAuditLogRepository(PlatformAdminDbContext dbContext)
    : EfRepository<PlatformAuditLog, PlatformAdminDbContext>(dbContext), IPlatformAuditLogRepository;
