using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface IStockPhotoProvider
{
    Task<IReadOnlyList<StockPhotoItem>> SearchAsync(
        string? search,
        string? category,
        int page,
        CancellationToken cancellationToken = default);
}
