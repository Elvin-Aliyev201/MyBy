namespace HPS.BuildingBlocks.Application.Data;

public enum PersistenceSaveStatus
{
    Succeeded = 0,
    ConcurrencyConflict = 1,
    UniqueConstraintViolation = 2
}

public sealed record PersistenceSaveOutcome(
    PersistenceSaveStatus Status,
    string? ConstraintDetail = null)
{
    public bool IsSucceeded => Status == PersistenceSaveStatus.Succeeded;
}

public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

    Task<PersistenceSaveOutcome> SaveChangesSafeAsync(CancellationToken cancellationToken = default);

    void ClearTracker();
}
