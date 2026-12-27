using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.PlatformAdmin.Application.Abstractions;

namespace HPS.Modules.PlatformAdmin.Infrastructure.Persistence;

internal sealed class PlatformAdminUnitOfWork(PlatformAdminDbContext dbContext)
    : EfUnitOfWork<PlatformAdminDbContext>(dbContext), IPlatformAdminUnitOfWork;
