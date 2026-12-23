using HPS.Modules.Orders.Application.Abstractions;

namespace HPS.Modules.Orders.Infrastructure.Concurrency;

internal sealed class StripedCartSessionLock : ICartSessionLock, IDisposable
{
    private const int StripeCount = 128;

    private readonly SemaphoreSlim[] _stripes;

    public StripedCartSessionLock()
    {
        _stripes = new SemaphoreSlim[StripeCount];
        for (var i = 0; i < StripeCount; i++)
        {
            _stripes[i] = new SemaphoreSlim(1, 1);
        }
    }

    public async Task<IAsyncDisposable> AcquireAsync(
        Guid tenantId,
        string sessionToken,
        CancellationToken cancellationToken = default)
    {
        var stripe = _stripes[ComputeStripeIndex(tenantId, sessionToken)];
        await stripe.WaitAsync(cancellationToken);
        return new Releaser(stripe);
    }

    public void Dispose()
    {
        for (var i = 0; i < _stripes.Length; i++)
        {
            _stripes[i].Dispose();
        }
    }

    private static int ComputeStripeIndex(Guid tenantId, string sessionToken)
    {
        var normalized = sessionToken.Trim();
        var hash = new HashCode();
        hash.Add(tenantId);
        hash.Add(normalized, StringComparer.Ordinal);
        return (hash.ToHashCode() & int.MaxValue) % StripeCount;
    }

    private sealed class Releaser(SemaphoreSlim semaphore) : IAsyncDisposable
    {
        private SemaphoreSlim? _semaphore = semaphore;

        public ValueTask DisposeAsync()
        {
            var current = Interlocked.Exchange(ref _semaphore, null);
            current?.Release();
            return ValueTask.CompletedTask;
        }
    }
}
