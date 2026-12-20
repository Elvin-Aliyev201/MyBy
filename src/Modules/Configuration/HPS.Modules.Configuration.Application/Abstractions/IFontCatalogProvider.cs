using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface IFontCatalogProvider
{
    Task<IReadOnlyList<FontCatalogItem>> GetFontsAsync(CancellationToken cancellationToken = default);
}
