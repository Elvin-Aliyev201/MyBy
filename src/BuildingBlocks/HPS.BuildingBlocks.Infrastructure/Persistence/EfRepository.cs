using HPS.BuildingBlocks.Application.Data;
using HPS.BuildingBlocks.Domain.Primitives;
using Microsoft.EntityFrameworkCore;

namespace HPS.BuildingBlocks.Infrastructure.Persistence;

public class EfRepository<TEntity, TContext>(TContext dbContext) : IRepository<TEntity>
    where TEntity : Entity
    where TContext : DbContext
{
    protected TContext DbContext { get; } = dbContext;
    protected DbSet<TEntity> DbSet { get; } = dbContext.Set<TEntity>();

    public virtual async Task<TEntity?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        await DbSet.FirstOrDefaultAsync(e => e.Id == id, cancellationToken);

    public virtual async Task<TEntity?> GetByIdAsNoTrackingAsync(Guid id, CancellationToken cancellationToken = default) =>
        await DbSet.AsNoTracking().FirstOrDefaultAsync(e => e.Id == id, cancellationToken);

    public virtual void Add(TEntity entity) => DbSet.Add(entity);

    public virtual void Update(TEntity entity) => DbSet.Update(entity);

    public virtual void Remove(TEntity entity) => DbSet.Remove(entity);
}
