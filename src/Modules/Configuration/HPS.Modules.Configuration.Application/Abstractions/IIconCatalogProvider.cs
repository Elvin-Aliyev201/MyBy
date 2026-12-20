using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface IIconCatalogProvider
{
    Task<IReadOnlyList<IconCatalogItem>> SearchAsync(
        string? search,
        string? prefix,
        int limit,
        CancellationToken cancellationToken = default);
}
