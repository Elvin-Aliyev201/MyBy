using System.Globalization;
using System.Text;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Analytics.Application.Contracts;
using HPS.Modules.Analytics.Application.Features.StoreAnalytics.Queries.GetStoreAnalyticsOverview;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Analytics.Presentation.Controllers;

[ApiController]
[Authorize]
[Route(BaseRoute)]
public sealed class StoreAnalyticsController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/tenants/{tenantId:guid}/analytics";
    private const string OverviewRoute = "overview";
    private const string ExportCsvRoute = "export-csv";
    private const string CsvContentType = "text/csv; charset=utf-8";

    [HttpGet(OverviewRoute)]
    [ProducesResponseType(typeof(StoreAnalyticsOverviewResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetOverview(
        [FromRoute] Guid tenantId,
        [FromQuery] string? range,
        CancellationToken cancellationToken)
    {
        var query = new GetStoreAnalyticsOverviewQuery(tenantId, range);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(ExportCsvRoute)]
    [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ExportCsv(
        [FromRoute] Guid tenantId,
        [FromQuery] string? range,
        CancellationToken cancellationToken)
    {
        var query = new GetStoreAnalyticsOverviewQuery(tenantId, range);
        var result = await Sender.SendAsync(query, cancellationToken);

        if (result.IsFailure)
        {
            return HandleFailure(result);
        }

        var overview = result.Value;
        var bytes = BuildOverviewCsvBytes(overview);
        var fileName = $"store-analytics-{overview.Range}-{DateTime.UtcNow:yyyyMMdd}.csv";

        return File(bytes, CsvContentType, fileName);
    }

    private static byte[] BuildOverviewCsvBytes(StoreAnalyticsOverviewResponse overview)
    {
        var sb = new StringBuilder();
        var invariant = CultureInfo.InvariantCulture;

        AppendCsvRow(sb, "Section", "Metric", "Value");
        AppendCsvRow(sb, "Summary", "TenantId", overview.TenantId.ToString());
        AppendCsvRow(sb, "Summary", "Range", overview.Range);
        AppendCsvRow(sb, "Summary", "FromUtc", overview.FromUtc.ToString("O", invariant));
        AppendCsvRow(sb, "Summary", "ToUtc", overview.ToUtc.ToString("O", invariant));
        AppendCsvRow(sb, "Summary", "Currency", overview.Currency);
        AppendCsvRow(sb, "Summary", "GrossRevenue", overview.GrossRevenue.ToString(invariant));
        AppendCsvRow(sb, "Summary", "RevenueChangePct", overview.RevenueChangePct?.ToString(invariant) ?? string.Empty);
        AppendCsvRow(sb, "Summary", "CompletedRevenue", overview.CompletedRevenue.ToString(invariant));
        AppendCsvRow(sb, "Summary", "CancelledRevenue", overview.CancelledRevenue.ToString(invariant));
        AppendCsvRow(sb, "Summary", "NetSubtotal", overview.NetSubtotal.ToString(invariant));
        AppendCsvRow(sb, "Summary", "TotalDiscounts", overview.TotalDiscounts.ToString(invariant));
        AppendCsvRow(sb, "Summary", "ShippingRevenue", overview.ShippingRevenue.ToString(invariant));
        AppendCsvRow(sb, "Summary", "TotalOrders", overview.TotalOrders.ToString(invariant));
        AppendCsvRow(sb, "Summary", "OrdersChangePct", overview.OrdersChangePct?.ToString(invariant) ?? string.Empty);
        AppendCsvRow(sb, "Summary", "AverageOrderValue", overview.AverageOrderValue.ToString(invariant));
        AppendCsvRow(sb, "Summary", "AovChangePct", overview.AovChangePct?.ToString(invariant) ?? string.Empty);
        AppendCsvRow(sb, "Summary", "ActiveCartsCount", overview.ActiveCartsCount.ToString(invariant));
        AppendCsvRow(sb, "Summary", "ConvertedCartsCount", overview.ConvertedCartsCount.ToString(invariant));
        AppendCsvRow(sb, "Summary", "AbandonedCartsCount", overview.AbandonedCartsCount.ToString(invariant));
        AppendCsvRow(sb, "Summary", "CartConversionRatePct", overview.CartConversionRatePct.ToString(invariant));
        AppendCsvRow(sb, "Summary", "RegisteredCustomersTotal", overview.RegisteredCustomersTotal.ToString(invariant));
        AppendCsvRow(sb, "Summary", "PeriodUniqueCustomers", overview.PeriodUniqueCustomers.ToString(invariant));
        AppendCsvRow(sb, "Summary", "RepeatCustomersCount", overview.RepeatCustomersCount.ToString(invariant));
        AppendCsvRow(sb, "Summary", "RepeatCustomerRatePct", overview.RepeatCustomerRatePct.ToString(invariant));

        sb.AppendLine();
        AppendCsvRow(sb, "BucketStartUtc", "Label", "Revenue", "CompletedRevenue", "OrdersCount", "UnitsSold");
        foreach (var point in overview.RevenueTrend)
        {
            AppendCsvRow(
                sb,
                point.BucketStartUtc.ToString("yyyy-MM-dd", invariant),
                point.Label,
                point.Revenue.ToString(invariant),
                point.CompletedRevenue.ToString(invariant),
                point.OrdersCount.ToString(invariant),
                point.UnitsSold.ToString(invariant));
        }

        sb.AppendLine();
        AppendCsvRow(sb, "ProductId", "Title", "Sku", "UnitsSold", "Revenue", "RevenueSharePct", "CurrentStock");
        foreach (var product in overview.TopProducts)
        {
            AppendCsvRow(
                sb,
                product.ProductId.ToString(),
                product.Title,
                product.Sku,
                product.UnitsSold.ToString(invariant),
                product.Revenue.ToString(invariant),
                product.RevenueSharePct.ToString(invariant),
                product.CurrentStock.ToString(invariant));
        }

        var preamble = Encoding.UTF8.GetPreamble();
        var payload = Encoding.UTF8.GetBytes(sb.ToString());
        var result = new byte[preamble.Length + payload.Length];
        Buffer.BlockCopy(preamble, 0, result, 0, preamble.Length);
        Buffer.BlockCopy(payload, 0, result, preamble.Length, payload.Length);
        return result;
    }

    private static void AppendCsvRow(StringBuilder sb, params string?[] values)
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

        var isNumeric = decimal.TryParse(
            value,
            NumberStyles.AllowLeadingSign | NumberStyles.AllowDecimalPoint,
            CultureInfo.InvariantCulture,
            out _);

        var neutralized = !isNumeric && value[0] is '=' or '+' or '-' or '@' or '\t' or '\r'
            ? $"'{value}"
            : value;

        var requiresQuotes = neutralized.IndexOfAny([',', '"', '\r', '\n']) >= 0;
        if (!requiresQuotes)
        {
            return neutralized;
        }

        return $"\"{neutralized.Replace("\"", "\"\"", StringComparison.Ordinal)}\"";
    }
}
