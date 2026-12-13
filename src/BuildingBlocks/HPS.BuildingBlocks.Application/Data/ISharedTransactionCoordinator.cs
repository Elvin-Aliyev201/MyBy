namespace HPS.BuildingBlocks.Application.Data;

public interface ISharedTransaction : IAsyncDisposable
{
    Task CommitAsync(CancellationToken cancellationToken = default);

    Task RollbackAsync(CancellationToken cancellationToken = default);
}

public interface ISharedTransactionCoordinator
{
    Task<ISharedTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default);
}
