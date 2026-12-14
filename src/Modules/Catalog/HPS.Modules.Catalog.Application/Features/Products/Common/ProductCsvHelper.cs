using System.Globalization;
using System.Text;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Entities;

namespace HPS.Modules.Catalog.Application.Features.Products.Common;

internal static class ProductCsvHelper
{
    public const string SkuColumn = "Sku";
    public const string TitleColumn = "Title";
    public const string SlugColumn = "Slug";
    public const string CategorySlugColumn = "CategorySlug";
    public const string PriceColumn = "Price";
    public const string CompareAtPriceColumn = "CompareAtPrice";
    public const string CurrencyColumn = "Currency";
    public const string StockQuantityColumn = "StockQuantity";
    public const string StatusColumn = "Status";
    public const string DescriptionColumn = "Description";

    private static readonly string[] ExportHeaders =
    [
        SkuColumn,
        TitleColumn,
        SlugColumn,
        CategorySlugColumn,
        PriceColumn,
        CompareAtPriceColumn,
        CurrencyColumn,
        StockQuantityColumn,
        StatusColumn,
        DescriptionColumn
    ];

    public static byte[] BuildCsvBytes(
        IReadOnlyList<Product> products,
        IReadOnlyDictionary<Guid, string> categorySlugsById)
    {
        var builder = new StringBuilder();
        builder.Append(string.Join(',', ExportHeaders));
        builder.Append("\r\n");

        foreach (var product in products)
        {
            var categorySlug = categorySlugsById.GetValueOrDefault(product.CategoryId, string.Empty);
            var fields = new[]
            {
                EscapeTextField(product.Sku),
                EscapeTextField(product.Title),
                EscapeTextField(product.Slug),
                EscapeTextField(categorySlug),
                product.Price.ToString("0.00", CultureInfo.InvariantCulture),
                product.CompareAtPrice?.ToString("0.00", CultureInfo.InvariantCulture) ?? string.Empty,
                EscapeTextField(product.Currency),
                product.StockQuantity.ToString(CultureInfo.InvariantCulture),
                product.Status.ToString(),
                EscapeTextField(product.Description ?? string.Empty)
            };

            builder.Append(string.Join(',', fields));
            builder.Append("\r\n");
        }

        var preamble = Encoding.UTF8.GetPreamble();
        var bodyBytes = Encoding.UTF8.GetBytes(builder.ToString());
        var result = new byte[preamble.Length + bodyBytes.Length];
        Buffer.BlockCopy(preamble, 0, result, 0, preamble.Length);
        Buffer.BlockCopy(bodyBytes, 0, result, preamble.Length, bodyBytes.Length);
        return result;
    }

    public static CsvParseResult ParseCsv(string content)
    {
        if (string.IsNullOrEmpty(content))
        {
            return new CsvParseResult(true, null, Array.Empty<IReadOnlyList<string>>());
        }

        var startIndex = content[0] == '\uFEFF' ? 1 : 0;
        var rows = new List<IReadOnlyList<string>>();
        var currentRow = new List<string>();
        var currentField = new StringBuilder();
        var inQuotes = false;
        var atFieldStart = true;
        var hasFieldContent = false;

        for (var i = startIndex; i < content.Length; i++)
        {
            var c = content[i];

            if (inQuotes)
            {
                if (c == '"')
                {
                    if (i + 1 < content.Length && content[i + 1] == '"')
                    {
                        currentField.Append('"');
                        i++;
                    }
                    else
                    {
                        inQuotes = false;
                    }
                }
                else
                {
                    currentField.Append(c);
                }

                continue;
            }

            if (atFieldStart && c == '"')
            {
                inQuotes = true;
                atFieldStart = false;
                hasFieldContent = true;
                continue;
            }

            if (c == ',')
            {
                currentRow.Add(currentField.ToString());
                currentField.Clear();
                atFieldStart = true;
                hasFieldContent = true;
                continue;
            }

            if (c == '\r' || c == '\n')
            {
                if (c == '\r' && i + 1 < content.Length && content[i + 1] == '\n')
                {
                    i++;
                }

                if (hasFieldContent || currentRow.Count > 0)
                {
                    currentRow.Add(currentField.ToString());
                    rows.Add(currentRow);
                    currentRow = [];
                }

                currentField.Clear();
                atFieldStart = true;
                hasFieldContent = false;
                continue;
            }

            atFieldStart = false;
            hasFieldContent = true;
            currentField.Append(c);
        }

        if (inQuotes)
        {
            return new CsvParseResult(false, "CSV content contains an unclosed quoted field.", Array.Empty<IReadOnlyList<string>>());
        }

        if (hasFieldContent || currentRow.Count > 0)
        {
            currentRow.Add(currentField.ToString());
            rows.Add(currentRow);
        }

        return new CsvParseResult(true, null, rows);
    }

    public static string Slugify(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return string.Empty;
        }

        var builder = new StringBuilder(value.Length);
        var previousWasHyphen = false;

        foreach (var ch in value.Trim().ToLowerInvariant())
        {
            if ((ch >= 'a' && ch <= 'z') || (ch >= '0' && ch <= '9'))
            {
                builder.Append(ch);
                previousWasHyphen = false;
            }
            else if (!previousWasHyphen && builder.Length > 0)
            {
                builder.Append('-');
                previousWasHyphen = true;
            }
        }

        var slug = builder.ToString().Trim('-');
        if (slug.Length > CatalogApplicationConstants.SlugMaxLength)
        {
            slug = slug[..CatalogApplicationConstants.SlugMaxLength].TrimEnd('-');
        }

        return slug;
    }

    private static string EscapeTextField(string value)
    {
        if (string.IsNullOrEmpty(value))
        {
            return string.Empty;
        }

        var neutralized = value[0] is '=' or '+' or '-' or '@' or '\t' or '\r'
            ? $"'{value}"
            : value;

        if (!neutralized.Contains(',') && !neutralized.Contains('"') && !neutralized.Contains('\r') && !neutralized.Contains('\n'))
        {
            return neutralized;
        }

        return $"\"{neutralized.Replace("\"", "\"\"", StringComparison.Ordinal)}\"";
    }

    internal sealed record CsvParseResult(
        bool IsValid,
        string? ErrorMessage,
        IReadOnlyList<IReadOnlyList<string>> Rows);
}
