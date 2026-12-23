using HPS.BuildingBlocks.Application.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace HPS.BuildingBlocks.Infrastructure.Persistence;

public class EfUnitOfWork<TContext>(TContext dbContext) : IUnitOfWork
    where TContext : DbContext
{
    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) =>
        dbContext.SaveChangesAsync(cancellationToken);

    public async Task<PersistenceSaveOutcome> SaveChangesSafeAsync(CancellationToken cancellationToken = default)
    {
        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            return new PersistenceSaveOutcome(PersistenceSaveStatus.Succeeded);
        }
        catch (DbUpdateConcurrencyException)
        {
            return new PersistenceSaveOutcome(PersistenceSaveStatus.ConcurrencyConflict);
        }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException sqlEx && (sqlEx.Number == 2601 || sqlEx.Number == 2627))
        {
            return new PersistenceSaveOutcome(PersistenceSaveStatus.UniqueConstraintViolation, sqlEx.Message);
        }
    }

    public void ClearTracker() => dbContext.ChangeTracker.Clear();
}
