using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface IStockVideoProvider
{
    Task<IReadOnlyList<StockVideoItem>> SearchAsync(
        string? search,
        string? category,
        CancellationToken cancellationToken = default);
}
