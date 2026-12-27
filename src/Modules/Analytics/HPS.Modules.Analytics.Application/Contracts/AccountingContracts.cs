using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Analytics.Application.Contracts;

public sealed record StoreExpenseResponse(
    Guid Id,
    Guid TenantId,
    string Category,
    string Title,
    decimal Amount,
    string Currency,
    DateTime IncurredOnUtc,
    bool IsRecurringMonthly,
    string? Notes,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);

public sealed record ExpenseCategoryBreakdownItem(
    string Category,
    decimal Amount,
    decimal SharePct,
    int Count);

public sealed record ProductMarginItem(
    Guid ProductId,
    string Title,
    string Sku,
    decimal Price,
    decimal? UnitCost,
    decimal? UnitMargin,
    decimal? MarginPct,
    int UnitsSold,
    decimal Revenue,
    decimal? TotalCost,
    decimal? TotalProfit);

public sealed record ProfitLossReportResponse(
    Guid TenantId,
    int Days,
    DateTime FromUtc,
    DateTime ToUtc,
    string Currency,
    decimal GrossRevenue,
    decimal CostOfGoodsSold,
    decimal GrossProfit,
    decimal GrossMarginPct,
    decimal TotalExpenses,
    decimal NetProfit,
    decimal NetMarginPct,
    int OrdersCount,
    int ProductsWithCostCount,
    int TotalProductsCount,
    IReadOnlyList<ExpenseCategoryBreakdownItem> ExpensesByCategory,
    IReadOnlyList<ProductMarginItem> ProductMargins);

public sealed record GetProfitLossReportQuery(
    Guid TenantId,
    int Days = 30) : IQuery<ProfitLossReportResponse>;

public sealed record GetStoreExpensesQuery(
    Guid TenantId,
    int Days = 90) : IQuery<IReadOnlyList<StoreExpenseResponse>>;

public sealed record CreateStoreExpenseCommand(
    Guid TenantId,
    string Category,
    string Title,
    decimal Amount,
    string Currency,
    DateTime IncurredOnUtc,
    bool IsRecurringMonthly,
    string? Notes) : ICommand<StoreExpenseResponse>;

public sealed record UpdateStoreExpenseCommand(
    Guid TenantId,
    Guid ExpenseId,
    string Category,
    string Title,
    decimal Amount,
    string Currency,
    DateTime IncurredOnUtc,
    bool IsRecurringMonthly,
    string? Notes) : ICommand<StoreExpenseResponse>;

public sealed record DeleteStoreExpenseCommand(
    Guid TenantId,
    Guid ExpenseId) : ICommand;

public sealed record UpsertProductCostCommand(
    Guid TenantId,
    Guid ProductId,
    decimal UnitCost,
    string Currency) : ICommand;
