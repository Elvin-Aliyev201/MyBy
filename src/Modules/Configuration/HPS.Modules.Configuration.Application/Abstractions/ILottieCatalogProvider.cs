using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface ILottieCatalogProvider
{
    Task<IReadOnlyList<LottieCatalogItem>> SearchAsync(
        string? search,
        string? category,
        CancellationToken cancellationToken = default);
}
