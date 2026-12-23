using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Ai.Application.Abstractions;

namespace HPS.Modules.Ai.Infrastructure.Persistence;

internal sealed class AiUnitOfWork(AiDbContext dbContext)
    : EfUnitOfWork<AiDbContext>(dbContext), IAiUnitOfWork;
