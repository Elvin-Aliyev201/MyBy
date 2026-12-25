using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Application.Abstractions;

public interface IStoreContextProvider
{
    Task<StoreContextSnapshot?> GetSnapshotAsync(Guid tenantId, CancellationToken cancellationToken);
}
