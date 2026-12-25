using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Ai.Infrastructure.Persistence;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace HPS.Modules.Ai.Infrastructure.Services;

internal sealed class StoreContextProvider(
    AiDbContext dbContext,
    ILogger<StoreContextProvider> logger) : IStoreContextProvider
{
    private const string SnapshotSql = """
        SELECT
            t.[Name] AS [TenantName],
            (SELECT COUNT(*) FROM [catalog].[Products] p WHERE p.[TenantId] = t.[Id]) AS [ProductCount],
            (SELECT COUNT(*) FROM [catalog].[Categories] c WHERE c.[TenantId] = t.[Id]) AS [CategoryCount],
            (SELECT COUNT(*) FROM [orders].[Orders] o WHERE o.[TenantId] = t.[Id]) AS [OrderCount],
            CAST(COALESCE((SELECT SUM(o.[TotalAmount]) FROM [orders].[Orders] o WHERE o.[TenantId] = t.[Id] AND o.[Status] <> N'Cancelled'), 0) AS decimal(18,2)) AS [TotalRevenue],
            (SELECT COUNT(*) FROM [catalog].[Products] p WHERE p.[TenantId] = t.[Id] AND p.[StockQuantity] <= 5) AS [LowStockCount]
        FROM [config].[Tenants] t
        WHERE t.[Id] = @tenantId
        """;

    public async Task<StoreContextSnapshot?> GetSnapshotAsync(Guid tenantId, CancellationToken cancellationToken)
    {
        if (tenantId == Guid.Empty)
        {
            return null;
        }

        try
        {
            var parameter = new SqlParameter("@tenantId", tenantId);
            var row = await dbContext.Database
                .SqlQueryRaw<StoreContextRow>(SnapshotSql, parameter)
                .FirstOrDefaultAsync(cancellationToken);

            if (row is null)
            {
                return null;
            }

            return new StoreContextSnapshot(
                row.TenantName,
                row.ProductCount,
                row.CategoryCount,
                row.OrderCount,
                row.TotalRevenue,
                row.LowStockCount);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to load store context snapshot for tenant {TenantId}.", tenantId);
            return null;
        }
    }

    private sealed class StoreContextRow
    {
        public string TenantName { get; init; } = string.Empty;
        public int ProductCount { get; init; }
        public int CategoryCount { get; init; }
        public int OrderCount { get; init; }
        public decimal TotalRevenue { get; init; }
        public int LowStockCount { get; init; }
    }
}
