using HPS.BuildingBlocks.Application.Data;
using Microsoft.EntityFrameworkCore;

namespace HPS.BuildingBlocks.Infrastructure.Persistence;

public class EfUnitOfWork<TContext>(TContext dbContext) : IUnitOfWork
    where TContext : DbContext
{
    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) =>
        dbContext.SaveChangesAsync(cancellationToken);
}
