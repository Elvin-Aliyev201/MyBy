using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Analytics.Application.Abstractions;
using HPS.Modules.Analytics.Application.Contracts;
using HPS.Modules.Analytics.Domain.Errors;

namespace HPS.Modules.Analytics.Application.Features.Accounting;

internal static class AccountingRules
{
    public static readonly IReadOnlySet<string> AllowedCategories = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "Rent",
        "Salary",
        "Marketing",
        "Logistics",
        "Utilities",
        "Software",
        "Packaging",
        "Other"
    };

    public static async Task<Result> EnsureAccessAsync(
        Guid tenantId,
        ICurrentUserContext currentUserContext,
        ITenantAccessService tenantAccessService,
        CancellationToken cancellationToken)
    {
        if (!currentUserContext.IsAuthenticated || currentUserContext.UserId is not { } userId)
        {
            return AnalyticsErrors.Unauthorized;
        }

        var decision = await tenantAccessService.CheckAccessAsync(
            tenantId,
            userId,
            TenantPermissions.AnalyticsView,
            cancellationToken);

        if (!decision.TenantExists)
        {
            return AnalyticsErrors.TenantNotFound;
        }

        return decision.HasAccess ? Result.Success() : AnalyticsErrors.TenantAccessDenied;
    }

    public static Result ValidateExpense(string category, string title, decimal amount)
    {
        if (string.IsNullOrWhiteSpace(title) || title.Trim().Length > 160)
        {
            return Error.Validation("Accounting.InvalidTitle", "Expense title must be between 1 and 160 characters.");
        }

        if (amount <= 0m)
        {
            return Error.Validation("Accounting.InvalidAmount", "Expense amount must be greater than zero.");
        }

        if (string.IsNullOrWhiteSpace(category) || !AllowedCategories.Contains(category.Trim()))
        {
            return Error.Validation("Accounting.InvalidCategory", $"Expense category '{category}' is not supported.");
        }

        return Result.Success();
    }

    public static string NormalizeCurrency(string? currency) =>
        string.IsNullOrWhiteSpace(currency) ? "AZN" : currency.Trim().ToUpperInvariant()[..Math.Min(3, currency.Trim().Length)];
}

public sealed class GetProfitLossReportQueryHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IStoreAccountingService accountingService)
    : IQueryHandler<GetProfitLossReportQuery, ProfitLossReportResponse>
{
    public async Task<Result<ProfitLossReportResponse>> HandleAsync(
        GetProfitLossReportQuery query,
        CancellationToken cancellationToken)
    {
        var access = await AccountingRules.EnsureAccessAsync(query.TenantId, currentUserContext, tenantAccessService, cancellationToken);
        if (access.IsFailure)
        {
            return Result.Failure<ProfitLossReportResponse>(access.Error);
        }

        var days = Math.Clamp(query.Days, 1, 365);
        var report = await accountingService.GetProfitLossAsync(query.TenantId, days, cancellationToken);
        return Result.Success(report);
    }
}

public sealed class GetStoreExpensesQueryHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IStoreAccountingService accountingService)
    : IQueryHandler<GetStoreExpensesQuery, IReadOnlyList<StoreExpenseResponse>>
{
    public async Task<Result<IReadOnlyList<StoreExpenseResponse>>> HandleAsync(
        GetStoreExpensesQuery query,
        CancellationToken cancellationToken)
    {
        var access = await AccountingRules.EnsureAccessAsync(query.TenantId, currentUserContext, tenantAccessService, cancellationToken);
        if (access.IsFailure)
        {
            return Result.Failure<IReadOnlyList<StoreExpenseResponse>>(access.Error);
        }

        var days = Math.Clamp(query.Days, 1, 365);
        var expenses = await accountingService.GetExpensesAsync(query.TenantId, days, cancellationToken);
        return Result.Success(expenses);
    }
}

public sealed class CreateStoreExpenseCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IStoreAccountingService accountingService)
    : ICommandHandler<CreateStoreExpenseCommand, StoreExpenseResponse>
{
    public async Task<Result<StoreExpenseResponse>> HandleAsync(
        CreateStoreExpenseCommand command,
        CancellationToken cancellationToken)
    {
        var access = await AccountingRules.EnsureAccessAsync(command.TenantId, currentUserContext, tenantAccessService, cancellationToken);
        if (access.IsFailure)
        {
            return Result.Failure<StoreExpenseResponse>(access.Error);
        }

        var valid = AccountingRules.ValidateExpense(command.Category, command.Title, command.Amount);
        if (valid.IsFailure)
        {
            return Result.Failure<StoreExpenseResponse>(valid.Error);
        }

        var created = await accountingService.CreateExpenseAsync(
            command.TenantId,
            command.Category.Trim(),
            command.Title.Trim(),
            Math.Round(command.Amount, 2, MidpointRounding.AwayFromZero),
            AccountingRules.NormalizeCurrency(command.Currency),
            command.IncurredOnUtc == default ? DateTime.UtcNow : DateTime.SpecifyKind(command.IncurredOnUtc, DateTimeKind.Utc),
            command.IsRecurringMonthly,
            string.IsNullOrWhiteSpace(command.Notes) ? null : command.Notes.Trim(),
            cancellationToken);

        return Result.Success(created);
    }
}

public sealed class UpdateStoreExpenseCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IStoreAccountingService accountingService)
    : ICommandHandler<UpdateStoreExpenseCommand, StoreExpenseResponse>
{
    public async Task<Result<StoreExpenseResponse>> HandleAsync(
        UpdateStoreExpenseCommand command,
        CancellationToken cancellationToken)
    {
        var access = await AccountingRules.EnsureAccessAsync(command.TenantId, currentUserContext, tenantAccessService, cancellationToken);
        if (access.IsFailure)
        {
            return Result.Failure<StoreExpenseResponse>(access.Error);
        }

        var valid = AccountingRules.ValidateExpense(command.Category, command.Title, command.Amount);
        if (valid.IsFailure)
        {
            return Result.Failure<StoreExpenseResponse>(valid.Error);
        }

        var updated = await accountingService.UpdateExpenseAsync(
            command.TenantId,
            command.ExpenseId,
            command.Category.Trim(),
            command.Title.Trim(),
            Math.Round(command.Amount, 2, MidpointRounding.AwayFromZero),
            AccountingRules.NormalizeCurrency(command.Currency),
            command.IncurredOnUtc == default ? DateTime.UtcNow : DateTime.SpecifyKind(command.IncurredOnUtc, DateTimeKind.Utc),
            command.IsRecurringMonthly,
            string.IsNullOrWhiteSpace(command.Notes) ? null : command.Notes.Trim(),
            cancellationToken);

        return updated is null
            ? Result.Failure<StoreExpenseResponse>(Error.NotFound("Accounting.ExpenseNotFound", "Expense record was not found."))
            : Result.Success(updated);
    }
}

public sealed class DeleteStoreExpenseCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IStoreAccountingService accountingService)
    : ICommandHandler<DeleteStoreExpenseCommand>
{
    public async Task<Result> HandleAsync(
        DeleteStoreExpenseCommand command,
        CancellationToken cancellationToken)
    {
        var access = await AccountingRules.EnsureAccessAsync(command.TenantId, currentUserContext, tenantAccessService, cancellationToken);
        if (access.IsFailure)
        {
            return access;
        }

        var deleted = await accountingService.DeleteExpenseAsync(command.TenantId, command.ExpenseId, cancellationToken);
        return deleted
            ? Result.Success()
            : Result.Failure(Error.NotFound("Accounting.ExpenseNotFound", "Expense record was not found."));
    }
}

public sealed class UpsertProductCostCommandHandler(
    ICurrentUserContext currentUserContext,
    ITenantAccessService tenantAccessService,
    IStoreAccountingService accountingService)
    : ICommandHandler<UpsertProductCostCommand>
{
    public async Task<Result> HandleAsync(
        UpsertProductCostCommand command,
        CancellationToken cancellationToken)
    {
        var access = await AccountingRules.EnsureAccessAsync(command.TenantId, currentUserContext, tenantAccessService, cancellationToken);
        if (access.IsFailure)
        {
            return access;
        }

        if (command.UnitCost < 0m)
        {
            return Error.Validation("Accounting.InvalidUnitCost", "Unit cost cannot be negative.");
        }

        await accountingService.UpsertProductCostAsync(
            command.TenantId,
            command.ProductId,
            Math.Round(command.UnitCost, 2, MidpointRounding.AwayFromZero),
            AccountingRules.NormalizeCurrency(command.Currency),
            cancellationToken);

        return Result.Success();
    }
}
