using HPS.Modules.Analytics.Application.Contracts;

namespace HPS.Modules.Analytics.Application.Abstractions;

public interface IStoreAccountingService
{
    Task<ProfitLossReportResponse> GetProfitLossAsync(
        Guid tenantId,
        int days,
        CancellationToken cancellationToken);

    Task<IReadOnlyList<StoreExpenseResponse>> GetExpensesAsync(
        Guid tenantId,
        int days,
        CancellationToken cancellationToken);

    Task<StoreExpenseResponse> CreateExpenseAsync(
        Guid tenantId,
        string category,
        string title,
        decimal amount,
        string currency,
        DateTime incurredOnUtc,
        bool isRecurringMonthly,
        string? notes,
        CancellationToken cancellationToken);

    Task<StoreExpenseResponse?> UpdateExpenseAsync(
        Guid tenantId,
        Guid expenseId,
        string category,
        string title,
        decimal amount,
        string currency,
        DateTime incurredOnUtc,
        bool isRecurringMonthly,
        string? notes,
        CancellationToken cancellationToken);

    Task<bool> DeleteExpenseAsync(
        Guid tenantId,
        Guid expenseId,
        CancellationToken cancellationToken);

    Task UpsertProductCostAsync(
        Guid tenantId,
        Guid productId,
        decimal unitCost,
        string currency,
        CancellationToken cancellationToken);
}
