namespace HPS.BuildingBlocks.Application.Caching;

public interface ICacheService
{
    string ProviderName { get; }
    Task<T?> GetAsync<T>(string key, CancellationToken cancellationToken = default);
    Task SetAsync<T>(string key, T value, TimeSpan absoluteExpiration, CancellationToken cancellationToken = default);
    Task<T> GetOrCreateAsync<T>(string key, Func<CancellationToken, Task<T>> factory, TimeSpan absoluteExpiration, CancellationToken cancellationToken = default);
    Task RemoveAsync(string key, CancellationToken cancellationToken = default);
    Task<long> GetNamespaceVersionAsync(string namespaceKey, CancellationToken cancellationToken = default);
    Task<long> BumpNamespaceVersionAsync(string namespaceKey, CancellationToken cancellationToken = default);
}
