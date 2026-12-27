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
            (SELECT COUNT(*) FROM [catalog].[Products] p WHERE p.[TenantId] = t.[Id] AND p.[StockQuantity] <= 5) AS [LowStockCount],
            CAST(COALESCE((SELECT SUM(o.[TotalAmount]) FROM [orders].[Orders] o WHERE o.[TenantId] = t.[Id] AND o.[Status] <> N'Cancelled' AND o.[CreatedAtUtc] >= DATEADD(day, -30, SYSUTCDATETIME())), 0) AS decimal(18,2)) AS [RevenueLast30Days],
            (SELECT COUNT(*) FROM [orders].[Orders] o WHERE o.[TenantId] = t.[Id] AND o.[CreatedAtUtc] >= DATEADD(day, -30, SYSUTCDATETIME())) AS [OrdersLast30Days],
            (SELECT COUNT(*) FROM [orders].[Orders] o WHERE o.[TenantId] = t.[Id] AND o.[Status] = N'Pending') AS [PendingOrdersCount],
            (SELECT COUNT(*) FROM [orders].[Coupons] cp WHERE cp.[TenantId] = t.[Id] AND cp.[IsActive] = 1) AS [ActiveCouponsCount],
            (SELECT COUNT(*) FROM [orders].[Campaigns] cm WHERE cm.[TenantId] = t.[Id] AND cm.[IsActive] = 1) AS [ActiveCampaignsCount],
            (SELECT COUNT(*) FROM [catalog].[Products] p WHERE p.[TenantId] = t.[Id] AND p.[Status] = N'Draft') AS [DraftProductsCount]
        FROM [config].[Tenants] t
        WHERE t.[Id] = @tenantId
        """;

    private const string TopProductsSql = """
        SELECT TOP (5) p.[Title], p.[Price], p.[StockQuantity]
        FROM [catalog].[Products] p
        WHERE p.[TenantId] = @tenantId AND p.[Status] = N'Active'
        ORDER BY p.[Price] DESC
        """;

    private const string LowStockProductsSql = """
        SELECT TOP (5) p.[Title], p.[Price], p.[StockQuantity]
        FROM [catalog].[Products] p
        WHERE p.[TenantId] = @tenantId AND p.[StockQuantity] <= 5
        ORDER BY p.[StockQuantity] ASC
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

            var topProducts = await dbContext.Database
                .SqlQueryRaw<ProductBriefRow>(TopProductsSql, new SqlParameter("@tenantId", tenantId))
                .ToListAsync(cancellationToken);

            var lowStockProducts = await dbContext.Database
                .SqlQueryRaw<ProductBriefRow>(LowStockProductsSql, new SqlParameter("@tenantId", tenantId))
                .ToListAsync(cancellationToken);

            var averageOrderValue = row.OrderCount > 0
                ? Math.Round(row.TotalRevenue / row.OrderCount, 2)
                : 0m;

            decimal expensesLast30Days = 0m;
            try
            {
                const string expensesSql = """
                    SELECT CAST(COALESCE(SUM(e.[Amount]), 0) AS decimal(18,2)) AS [Value]
                    FROM [analytics].[StoreExpenses] e
                    WHERE e.[TenantId] = @tenantId AND e.[IncurredOnUtc] >= DATEADD(day, -30, SYSUTCDATETIME())
                    """;
                var expenseScalar = await dbContext.Database
                    .SqlQueryRaw<decimal>(expensesSql, new SqlParameter("@tenantId", tenantId))
                    .FirstOrDefaultAsync(cancellationToken);
                expensesLast30Days = expenseScalar;
            }
            catch (Exception) when (!cancellationToken.IsCancellationRequested)
            {
                expensesLast30Days = 0m;
            }

            return new StoreContextSnapshot(
                row.TenantName,
                row.ProductCount,
                row.CategoryCount,
                row.OrderCount,
                row.TotalRevenue,
                row.LowStockCount,
                row.RevenueLast30Days,
                row.OrdersLast30Days,
                row.PendingOrdersCount,
                averageOrderValue,
                row.ActiveCouponsCount,
                row.ActiveCampaignsCount,
                row.DraftProductsCount,
                topProducts.Select(p => new StoreContextProductBrief(p.Title, p.Price, p.StockQuantity)).ToList(),
                lowStockProducts.Select(p => new StoreContextProductBrief(p.Title, p.Price, p.StockQuantity)).ToList(),
                expensesLast30Days);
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
        public decimal RevenueLast30Days { get; init; }
        public int OrdersLast30Days { get; init; }
        public int PendingOrdersCount { get; init; }
        public int ActiveCouponsCount { get; init; }
        public int ActiveCampaignsCount { get; init; }
        public int DraftProductsCount { get; init; }
    }

    private sealed class ProductBriefRow
    {
        public string Title { get; init; } = string.Empty;
        public decimal Price { get; init; }
        public int StockQuantity { get; init; }
    }
}
