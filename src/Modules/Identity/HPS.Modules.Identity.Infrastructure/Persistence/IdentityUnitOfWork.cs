using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Identity.Application.Abstractions;

namespace HPS.Modules.Identity.Infrastructure.Persistence;

internal sealed class IdentityUnitOfWork(IdentityDbContext dbContext)
    : EfUnitOfWork<IdentityDbContext>(dbContext), IIdentityUnitOfWork;
