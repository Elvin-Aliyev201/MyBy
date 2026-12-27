using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface IDividerCatalogProvider
{
    Task<IReadOnlyList<DividerCatalogItem>> SearchAsync(
        string? search,
        string? category,
        CancellationToken cancellationToken = default);
}
