using System.Data;
using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Analytics.Application.Abstractions;
using HPS.Modules.Analytics.Application.Contracts;
using Microsoft.Data.SqlClient;

namespace HPS.Modules.Analytics.Infrastructure.Services;

internal sealed class SqlStoreAccountingService(SharedDbConnectionScope connectionScope) : IStoreAccountingService
{
    private static readonly SemaphoreSlim SchemaLock = new(1, 1);
    private static volatile bool _schemaEnsured;

    private const string EnsureSchemaSql = """
        IF SCHEMA_ID(N'analytics') IS NULL
            EXEC(N'CREATE SCHEMA [analytics]');

        IF OBJECT_ID(N'[analytics].[StoreExpenses]', N'U') IS NULL
        BEGIN
            CREATE TABLE [analytics].[StoreExpenses] (
                [Id] uniqueidentifier NOT NULL PRIMARY KEY,
                [TenantId] uniqueidentifier NOT NULL,
                [Category] nvarchar(48) NOT NULL,
                [Title] nvarchar(160) NOT NULL,
                [Amount] decimal(18,2) NOT NULL,
                [Currency] nvarchar(8) NOT NULL,
                [IncurredOnUtc] datetime2 NOT NULL,
                [IsRecurringMonthly] bit NOT NULL DEFAULT(0),
                [Notes] nvarchar(500) NULL,
                [CreatedAtUtc] datetime2 NOT NULL,
                [UpdatedAtUtc] datetime2 NULL
            );
            CREATE INDEX [IX_StoreExpenses_Tenant_IncurredOn]
                ON [analytics].[StoreExpenses]([TenantId], [IncurredOnUtc] DESC);
        END

        IF OBJECT_ID(N'[analytics].[ProductCostEntries]', N'U') IS NULL
        BEGIN
            CREATE TABLE [analytics].[ProductCostEntries] (
                [TenantId] uniqueidentifier NOT NULL,
                [ProductId] uniqueidentifier NOT NULL,
                [UnitCost] decimal(18,2) NOT NULL,
                [Currency] nvarchar(8) NOT NULL,
                [UpdatedAtUtc] datetime2 NOT NULL,
                CONSTRAINT [PK_ProductCostEntries] PRIMARY KEY ([TenantId], [ProductId])
            );
        END
        """;

    public async Task<ProfitLossReportResponse> GetProfitLossAsync(
        Guid tenantId,
        int days,
        CancellationToken cancellationToken)
    {
        var conn = await GetReadyConnectionAsync(cancellationToken);
        var toUtc = DateTime.UtcNow;
        var fromUtc = toUtc.AddDays(-days);

        decimal grossRevenue = 0m;
        var ordersCount = 0;
        const string revenueSql = """
            SELECT
                CAST(COALESCE(SUM(o.[TotalAmount]), 0) AS decimal(18,2)),
                COUNT(*)
            FROM [orders].[Orders] o
            WHERE o.[TenantId] = @tenantId
              AND o.[Status] <> N'Cancelled'
              AND o.[CreatedAtUtc] >= @fromUtc
            """;

        await using (var cmd = new SqlCommand(revenueSql, conn))
        {
            cmd.Parameters.Add(new SqlParameter("@tenantId", tenantId));
            cmd.Parameters.Add(new SqlParameter("@fromUtc", fromUtc));
            await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
            if (await reader.ReadAsync(cancellationToken))
            {
                grossRevenue = reader.GetDecimal(0);
                ordersCount = reader.GetInt32(1);
            }
        }

        decimal cogs = 0m;
        const string cogsSql = """
            SELECT CAST(COALESCE(SUM(oi.[Quantity] * COALESCE(pc.[UnitCost], 0)), 0) AS decimal(18,2))
            FROM [orders].[OrderItems] oi
            INNER JOIN [orders].[Orders] o ON o.[Id] = oi.[OrderId]
            LEFT JOIN [analytics].[ProductCostEntries] pc
                ON pc.[TenantId] = o.[TenantId] AND pc.[ProductId] = oi.[ProductId]
            WHERE o.[TenantId] = @tenantId
              AND o.[Status] <> N'Cancelled'
              AND o.[CreatedAtUtc] >= @fromUtc
            """;

        await using (var cmd = new SqlCommand(cogsSql, conn))
        {
            cmd.Parameters.Add(new SqlParameter("@tenantId", tenantId));
            cmd.Parameters.Add(new SqlParameter("@fromUtc", fromUtc));
            var scalar = await cmd.ExecuteScalarAsync(cancellationToken);
            cogs = scalar is decimal d ? d : Convert.ToDecimal(scalar ?? 0m);
        }

        var rawCategories = new List<(string Category, decimal Amount, int Count)>();
        decimal totalExpenses = 0m;
        const string expensesAggSql = """
            SELECT [Category], CAST(SUM([Amount]) AS decimal(18,2)), COUNT(*)
            FROM [analytics].[StoreExpenses]
            WHERE [TenantId] = @tenantId
              AND [IncurredOnUtc] >= @fromUtc
            GROUP BY [Category]
            ORDER BY SUM([Amount]) DESC
            """;

        await using (var cmd = new SqlCommand(expensesAggSql, conn))
        {
            cmd.Parameters.Add(new SqlParameter("@tenantId", tenantId));
            cmd.Parameters.Add(new SqlParameter("@fromUtc", fromUtc));
            await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                var cat = reader.GetString(0);
                var amt = reader.GetDecimal(1);
                var cnt = reader.GetInt32(2);
                rawCategories.Add((cat, amt, cnt));
                totalExpenses += amt;
            }
        }

        var expensesByCategory = rawCategories
            .Select(c => new ExpenseCategoryBreakdownItem(
                c.Category,
                c.Amount,
                totalExpenses > 0m ? Math.Round(c.Amount * 100m / totalExpenses, 1, MidpointRounding.AwayFromZero) : 0m,
                c.Count))
            .ToList();

        var productMargins = new List<ProductMarginItem>();
        const string marginsSql = """
            SELECT
                p.[Id],
                p.[Title],
                p.[Sku],
                p.[Price],
                pc.[UnitCost],
                CAST(COALESCE(sales.[UnitsSold], 0) AS int) AS [UnitsSold],
                CAST(COALESCE(sales.[Revenue], 0) AS decimal(18,2)) AS [Revenue]
            FROM [catalog].[Products] p
            LEFT JOIN [analytics].[ProductCostEntries] pc
                ON pc.[TenantId] = p.[TenantId] AND pc.[ProductId] = p.[Id]
            LEFT JOIN (
                SELECT
                    oi.[ProductId],
                    SUM(oi.[Quantity]) AS [UnitsSold],
                    SUM(oi.[LineTotal]) AS [Revenue]
                FROM [orders].[OrderItems] oi
                INNER JOIN [orders].[Orders] o ON o.[Id] = oi.[OrderId]
                WHERE o.[TenantId] = @tenantId
                  AND o.[Status] <> N'Cancelled'
                  AND o.[CreatedAtUtc] >= @fromUtc
                GROUP BY oi.[ProductId]
            ) sales ON sales.[ProductId] = p.[Id]
            WHERE p.[TenantId] = @tenantId
            ORDER BY COALESCE(sales.[Revenue], 0) DESC, p.[Title] ASC
            """;

        await using (var cmd = new SqlCommand(marginsSql, conn))
        {
            cmd.Parameters.Add(new SqlParameter("@tenantId", tenantId));
            cmd.Parameters.Add(new SqlParameter("@fromUtc", fromUtc));
            await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
            while (await reader.ReadAsync(cancellationToken))
            {
                var productId = reader.GetGuid(0);
                var title = reader.GetString(1);
                var sku = reader.GetString(2);
                var price = reader.GetDecimal(3);
                decimal? unitCost = reader.IsDBNull(4) ? null : reader.GetDecimal(4);
                var unitsSold = reader.GetInt32(5);
                var revenue = reader.GetDecimal(6);

                decimal? unitMargin = unitCost.HasValue ? Math.Round(price - unitCost.Value, 2, MidpointRounding.AwayFromZero) : null;
                decimal? marginPct = unitCost.HasValue && price > 0m
                    ? Math.Round((price - unitCost.Value) * 100m / price, 1, MidpointRounding.AwayFromZero)
                    : null;
                decimal? totalCost = unitCost.HasValue ? Math.Round(unitCost.Value * unitsSold, 2, MidpointRounding.AwayFromZero) : null;
                decimal? totalProfit = totalCost.HasValue ? Math.Round(revenue - totalCost.Value, 2, MidpointRounding.AwayFromZero) : null;

                productMargins.Add(new ProductMarginItem(
                    productId,
                    title,
                    sku,
                    price,
                    unitCost,
                    unitMargin,
                    marginPct,
                    unitsSold,
                    revenue,
                    totalCost,
                    totalProfit));
            }
        }

        var grossProfit = Math.Round(grossRevenue - cogs, 2, MidpointRounding.AwayFromZero);
        var grossMarginPct = grossRevenue > 0m ? Math.Round(grossProfit * 100m / grossRevenue, 1, MidpointRounding.AwayFromZero) : 0m;
        var netProfit = Math.Round(grossProfit - totalExpenses, 2, MidpointRounding.AwayFromZero);
        var netMarginPct = grossRevenue > 0m ? Math.Round(netProfit * 100m / grossRevenue, 1, MidpointRounding.AwayFromZero) : 0m;
        var productsWithCostCount = productMargins.Count(p => p.UnitCost.HasValue);

        return new ProfitLossReportResponse(
            tenantId,
            days,
            fromUtc,
            toUtc,
            "AZN",
            grossRevenue,
            cogs,
            grossProfit,
            grossMarginPct,
            totalExpenses,
            netProfit,
            netMarginPct,
            ordersCount,
            productsWithCostCount,
            productMargins.Count,
            expensesByCategory,
            productMargins);
    }

    public async Task<IReadOnlyList<StoreExpenseResponse>> GetExpensesAsync(
        Guid tenantId,
        int days,
        CancellationToken cancellationToken)
    {
        var conn = await GetReadyConnectionAsync(cancellationToken);
        var fromUtc = DateTime.UtcNow.AddDays(-days);
        var list = new List<StoreExpenseResponse>();

        const string sql = """
            SELECT [Id], [TenantId], [Category], [Title], [Amount], [Currency],
                   [IncurredOnUtc], [IsRecurringMonthly], [Notes], [CreatedAtUtc], [UpdatedAtUtc]
            FROM [analytics].[StoreExpenses]
            WHERE [TenantId] = @tenantId AND [IncurredOnUtc] >= @fromUtc
            ORDER BY [IncurredOnUtc] DESC, [CreatedAtUtc] DESC
            """;

        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add(new SqlParameter("@tenantId", tenantId));
        cmd.Parameters.Add(new SqlParameter("@fromUtc", fromUtc));

        await using var reader = await cmd.ExecuteReaderAsync(cancellationToken);
        while (await reader.ReadAsync(cancellationToken))
        {
            list.Add(ReadExpense(reader));
        }

        return list;
    }

    public async Task<StoreExpenseResponse> CreateExpenseAsync(
        Guid tenantId,
        string category,
        string title,
        decimal amount,
        string currency,
        DateTime incurredOnUtc,
        bool isRecurringMonthly,
        string? notes,
        CancellationToken cancellationToken)
    {
        var conn = await GetReadyConnectionAsync(cancellationToken);
        var id = Guid.NewGuid();
        var now = DateTime.UtcNow;

        const string sql = """
            INSERT INTO [analytics].[StoreExpenses]
                ([Id], [TenantId], [Category], [Title], [Amount], [Currency], [IncurredOnUtc], [IsRecurringMonthly], [Notes], [CreatedAtUtc])
            VALUES
                (@id, @tenantId, @category, @title, @amount, @currency, @incurredOnUtc, @isRecurring, @notes, @createdAtUtc)
            """;

        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add(new SqlParameter("@id", id));
        cmd.Parameters.Add(new SqlParameter("@tenantId", tenantId));
        cmd.Parameters.Add(new SqlParameter("@category", category));
        cmd.Parameters.Add(new SqlParameter("@title", title));
        cmd.Parameters.Add(new SqlParameter("@amount", amount));
        cmd.Parameters.Add(new SqlParameter("@currency", currency));
        cmd.Parameters.Add(new SqlParameter("@incurredOnUtc", incurredOnUtc));
        cmd.Parameters.Add(new SqlParameter("@isRecurring", isRecurringMonthly));
        cmd.Parameters.Add(new SqlParameter("@notes", (object?)notes ?? DBNull.Value));
        cmd.Parameters.Add(new SqlParameter("@createdAtUtc", now));
        await cmd.ExecuteNonQueryAsync(cancellationToken);

        return new StoreExpenseResponse(
            id, tenantId, category, title, amount, currency, incurredOnUtc, isRecurringMonthly, notes, now, null);
    }

    public async Task<StoreExpenseResponse?> UpdateExpenseAsync(
        Guid tenantId,
        Guid expenseId,
        string category,
        string title,
        decimal amount,
        string currency,
        DateTime incurredOnUtc,
        bool isRecurringMonthly,
        string? notes,
        CancellationToken cancellationToken)
    {
        var conn = await GetReadyConnectionAsync(cancellationToken);
        var now = DateTime.UtcNow;

        const string updateSql = """
            UPDATE [analytics].[StoreExpenses]
            SET [Category] = @category,
                [Title] = @title,
                [Amount] = @amount,
                [Currency] = @currency,
                [IncurredOnUtc] = @incurredOnUtc,
                [IsRecurringMonthly] = @isRecurring,
                [Notes] = @notes,
                [UpdatedAtUtc] = @updatedAtUtc
            WHERE [Id] = @id AND [TenantId] = @tenantId
            """;

        await using (var cmd = new SqlCommand(updateSql, conn))
        {
            cmd.Parameters.Add(new SqlParameter("@id", expenseId));
            cmd.Parameters.Add(new SqlParameter("@tenantId", tenantId));
            cmd.Parameters.Add(new SqlParameter("@category", category));
            cmd.Parameters.Add(new SqlParameter("@title", title));
            cmd.Parameters.Add(new SqlParameter("@amount", amount));
            cmd.Parameters.Add(new SqlParameter("@currency", currency));
            cmd.Parameters.Add(new SqlParameter("@incurredOnUtc", incurredOnUtc));
            cmd.Parameters.Add(new SqlParameter("@isRecurring", isRecurringMonthly));
            cmd.Parameters.Add(new SqlParameter("@notes", (object?)notes ?? DBNull.Value));
            cmd.Parameters.Add(new SqlParameter("@updatedAtUtc", now));
            var affected = await cmd.ExecuteNonQueryAsync(cancellationToken);
            if (affected == 0)
            {
                return null;
            }
        }

        const string selectSql = """
            SELECT [Id], [TenantId], [Category], [Title], [Amount], [Currency],
                   [IncurredOnUtc], [IsRecurringMonthly], [Notes], [CreatedAtUtc], [UpdatedAtUtc]
            FROM [analytics].[StoreExpenses]
            WHERE [Id] = @id AND [TenantId] = @tenantId
            """;

        await using var selectCmd = new SqlCommand(selectSql, conn);
        selectCmd.Parameters.Add(new SqlParameter("@id", expenseId));
        selectCmd.Parameters.Add(new SqlParameter("@tenantId", tenantId));
        await using var reader = await selectCmd.ExecuteReaderAsync(cancellationToken);
        return await reader.ReadAsync(cancellationToken) ? ReadExpense(reader) : null;
    }

    public async Task<bool> DeleteExpenseAsync(
        Guid tenantId,
        Guid expenseId,
        CancellationToken cancellationToken)
    {
        var conn = await GetReadyConnectionAsync(cancellationToken);
        const string sql = "DELETE FROM [analytics].[StoreExpenses] WHERE [Id] = @id AND [TenantId] = @tenantId";
        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add(new SqlParameter("@id", expenseId));
        cmd.Parameters.Add(new SqlParameter("@tenantId", tenantId));
        return await cmd.ExecuteNonQueryAsync(cancellationToken) > 0;
    }

    public async Task UpsertProductCostAsync(
        Guid tenantId,
        Guid productId,
        decimal unitCost,
        string currency,
        CancellationToken cancellationToken)
    {
        var conn = await GetReadyConnectionAsync(cancellationToken);
        const string sql = """
            MERGE [analytics].[ProductCostEntries] AS target
            USING (SELECT @tenantId AS [TenantId], @productId AS [ProductId]) AS source
            ON target.[TenantId] = source.[TenantId] AND target.[ProductId] = source.[ProductId]
            WHEN MATCHED THEN
                UPDATE SET [UnitCost] = @unitCost, [Currency] = @currency, [UpdatedAtUtc] = @updatedAtUtc
            WHEN NOT MATCHED THEN
                INSERT ([TenantId], [ProductId], [UnitCost], [Currency], [UpdatedAtUtc])
                VALUES (@tenantId, @productId, @unitCost, @currency, @updatedAtUtc);
            """;

        await using var cmd = new SqlCommand(sql, conn);
        cmd.Parameters.Add(new SqlParameter("@tenantId", tenantId));
        cmd.Parameters.Add(new SqlParameter("@productId", productId));
        cmd.Parameters.Add(new SqlParameter("@unitCost", unitCost));
        cmd.Parameters.Add(new SqlParameter("@currency", currency));
        cmd.Parameters.Add(new SqlParameter("@updatedAtUtc", DateTime.UtcNow));
        await cmd.ExecuteNonQueryAsync(cancellationToken);
    }

    private async Task<SqlConnection> GetReadyConnectionAsync(CancellationToken cancellationToken)
    {
        var conn = (SqlConnection)connectionScope.Connection;
        if (conn.State != ConnectionState.Open)
        {
            await conn.OpenAsync(cancellationToken);
        }

        if (!_schemaEnsured)
        {
            await SchemaLock.WaitAsync(cancellationToken);
            try
            {
                if (!_schemaEnsured)
                {
                    await using var ddl = new SqlCommand(EnsureSchemaSql, conn);
                    await ddl.ExecuteNonQueryAsync(cancellationToken);
                    _schemaEnsured = true;
                }
            }
            finally
            {
                SchemaLock.Release();
            }
        }

        return conn;
    }

    private static StoreExpenseResponse ReadExpense(SqlDataReader reader) =>
        new(
            reader.GetGuid(0),
            reader.GetGuid(1),
            reader.GetString(2),
            reader.GetString(3),
            reader.GetDecimal(4),
            reader.GetString(5),
            reader.GetDateTime(6),
            reader.GetBoolean(7),
            reader.IsDBNull(8) ? null : reader.GetString(8),
            reader.GetDateTime(9),
            reader.IsDBNull(10) ? null : reader.GetDateTime(10));
}
