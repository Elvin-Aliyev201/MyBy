using System.Globalization;
using System.Text;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Analytics.Application.Contracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Analytics.Presentation.Controllers;

[ApiController]
[Authorize]
[Route(BaseRoute)]
public sealed class StoreAccountingController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}/accounting";

    [HttpGet("profit-loss")]
    [ProducesResponseType(typeof(ProfitLossReportResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetProfitLoss(
        [FromRoute] Guid tenantId,
        [FromQuery] int days = 30,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new GetProfitLossReportQuery(tenantId, days), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet("expenses")]
    [ProducesResponseType(typeof(IReadOnlyList<StoreExpenseResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetExpenses(
        [FromRoute] Guid tenantId,
        [FromQuery] int days = 90,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new GetStoreExpensesQuery(tenantId, days), cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost("expenses")]
    [ProducesResponseType(typeof(StoreExpenseResponse), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateExpense(
        [FromRoute] Guid tenantId,
        [FromBody] UpsertExpenseRequest request,
        CancellationToken cancellationToken = default)
    {
        var command = new CreateStoreExpenseCommand(
            tenantId,
            request.Category,
            request.Title,
            request.Amount,
            request.Currency ?? "AZN",
            request.IncurredOnUtc,
            request.IsRecurringMonthly,
            request.Notes);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, value => StatusCode(StatusCodes.Status201Created, value));
    }

    [HttpPut("expenses/{expenseId:guid}")]
    [ProducesResponseType(typeof(StoreExpenseResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateExpense(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid expenseId,
        [FromBody] UpsertExpenseRequest request,
        CancellationToken cancellationToken = default)
    {
        var command = new UpdateStoreExpenseCommand(
            tenantId,
            expenseId,
            request.Category,
            request.Title,
            request.Amount,
            request.Currency ?? "AZN",
            request.IncurredOnUtc,
            request.IsRecurringMonthly,
            request.Notes);

        var result = await Sender.SendAsync(command, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpDelete("expenses/{expenseId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteExpense(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid expenseId,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(new DeleteStoreExpenseCommand(tenantId, expenseId), cancellationToken);
        return result.IsSuccess ? NoContent() : HandleFailure(result);
    }

    [HttpPut("product-costs/{productId:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpsertProductCost(
        [FromRoute] Guid tenantId,
        [FromRoute] Guid productId,
        [FromBody] UpsertProductCostRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.SendAsync(
            new UpsertProductCostCommand(tenantId, productId, request.UnitCost, request.Currency ?? "AZN"),
            cancellationToken);
        return result.IsSuccess ? NoContent() : HandleFailure(result);
    }

    [HttpGet("export-csv")]
    public async Task<IActionResult> ExportCsv(
        [FromRoute] Guid tenantId,
        [FromQuery] int days = 30,
        CancellationToken cancellationToken = default)
    {
        var pnlResult = await Sender.SendAsync(new GetProfitLossReportQuery(tenantId, days), cancellationToken);
        if (pnlResult.IsFailure)
        {
            return HandleFailure(pnlResult);
        }

        var expensesResult = await Sender.SendAsync(new GetStoreExpensesQuery(tenantId, days), cancellationToken);
        if (expensesResult.IsFailure)
        {
            return HandleFailure(expensesResult);
        }

        var pnl = pnlResult.Value;
        var inv = CultureInfo.InvariantCulture;
        var sb = new StringBuilder();
        AppendRow(sb, "Section", "Metric", "Value");
        AppendRow(sb, "PnL", "GrossRevenue", pnl.GrossRevenue.ToString(inv));
        AppendRow(sb, "PnL", "CostOfGoodsSold", pnl.CostOfGoodsSold.ToString(inv));
        AppendRow(sb, "PnL", "GrossProfit", pnl.GrossProfit.ToString(inv));
        AppendRow(sb, "PnL", "GrossMarginPct", pnl.GrossMarginPct.ToString(inv));
        AppendRow(sb, "PnL", "TotalExpenses", pnl.TotalExpenses.ToString(inv));
        AppendRow(sb, "PnL", "NetProfit", pnl.NetProfit.ToString(inv));
        AppendRow(sb, "PnL", "NetMarginPct", pnl.NetMarginPct.ToString(inv));
        sb.AppendLine();
        AppendRow(sb, "ExpenseDate", "Category", "Title", "Amount", "Currency", "RecurringMonthly");
        foreach (var e in expensesResult.Value)
        {
            AppendRow(sb, e.IncurredOnUtc.ToString("yyyy-MM-dd", inv), e.Category, e.Title, e.Amount.ToString(inv), e.Currency, e.IsRecurringMonthly ? "Yes" : "No");
        }

        var preamble = Encoding.UTF8.GetPreamble();
        var body = Encoding.UTF8.GetBytes(sb.ToString());
        var bytes = new byte[preamble.Length + body.Length];
        Buffer.BlockCopy(preamble, 0, bytes, 0, preamble.Length);
        Buffer.BlockCopy(body, 0, bytes, preamble.Length, body.Length);
        return File(bytes, "text/csv; charset=utf-8", $"accounting-pnl-{days}d-{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    private static void AppendRow(StringBuilder sb, params string?[] values)
    {
        for (var i = 0; i < values.Length; i++)
        {
            if (i > 0)
            {
                sb.Append(',');
            }

            sb.Append(EscapeCsv(values[i]));
        }

        sb.AppendLine();
    }

    private static string EscapeCsv(string? value)
    {
        if (string.IsNullOrEmpty(value))
        {
            return string.Empty;
        }

        var isNumeric = decimal.TryParse(value, NumberStyles.AllowLeadingSign | NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out _);
        var safe = !isNumeric && value[0] is '=' or '+' or '-' or '@' or '\t' or '\r' ? $"'{value}" : value;
        return safe.IndexOfAny([',', '"', '\r', '\n']) >= 0 ? $"\"{safe.Replace("\"", "\"\"", StringComparison.Ordinal)}\"" : safe;
    }

    public sealed record UpsertExpenseRequest(
        string Category,
        string Title,
        decimal Amount,
        string? Currency,
        DateTime IncurredOnUtc,
        bool IsRecurringMonthly,
        string? Notes);

    public sealed record UpsertProductCostRequest(
        decimal UnitCost,
        string? Currency);
}
