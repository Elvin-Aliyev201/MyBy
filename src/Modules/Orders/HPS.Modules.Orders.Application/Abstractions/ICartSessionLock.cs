namespace HPS.Modules.Orders.Application.Abstractions;

public interface ICartSessionLock
{
    Task<IAsyncDisposable> AcquireAsync(
        Guid tenantId,
        string sessionToken,
        CancellationToken cancellationToken = default);
}
