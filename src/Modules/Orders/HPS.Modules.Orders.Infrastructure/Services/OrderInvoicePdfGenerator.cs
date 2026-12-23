using System.Globalization;
using HPS.Modules.Orders.Application.Abstractions;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace HPS.Modules.Orders.Infrastructure.Services;

public sealed class OrderInvoicePdfGenerator : IOrderInvoicePdfGenerator
{
    static OrderInvoicePdfGenerator()
    {
        QuestPDF.Settings.License = LicenseType.Community;
        QuestPDF.Settings.CheckIfAllTextGlyphsAreAvailable = false;
    }

    public byte[] Generate(OrderInvoiceDocumentData data)
    {
        ArgumentNullException.ThrowIfNull(data);

        var document = Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(40);
                page.PageColor(Colors.White);
                page.DefaultTextStyle(style => style.FontSize(9.5f).FontColor(Colors.Grey.Darken3));

                page.Header().Element(header => ComposeHeader(header, data));
                page.Content().Element(content => ComposeContent(content, data));
                page.Footer().Element(footer => ComposeFooter(footer, data));
            });
        });

        return document.GeneratePdf();
    }

    private static void ComposeHeader(IContainer container, OrderInvoiceDocumentData data)
    {
        container.Column(column =>
        {
            column.Item().Row(row =>
            {
                row.RelativeItem().Column(left =>
                {
                    left.Item().Text(data.StoreName)
                        .FontSize(20)
                        .SemiBold()
                        .FontColor(Colors.Grey.Darken4);

                    left.Item().Text(data.StoreSlug)
                        .FontSize(9)
                        .FontColor(Colors.Grey.Darken1);
                });

                row.RelativeItem().AlignRight().Column(right =>
                {
                    right.Item().Text($"INV-{data.OrderNumber}")
                        .FontSize(16)
                        .SemiBold()
                        .FontColor(Colors.Grey.Darken4);

                    right.Item().Text($"Date (UTC): {data.CreatedAtUtc.ToString("yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture)}")
                        .FontSize(9)
                        .FontColor(Colors.Grey.Darken1);

                    right.Item().Text($"Status: {data.Status}")
                        .FontSize(9)
                        .SemiBold()
                        .FontColor(Colors.Grey.Darken2);

                    right.Item().Text($"Payment: {data.PaymentMethod}")
                        .FontSize(9)
                        .FontColor(Colors.Grey.Darken1);
                });
            });

            column.Item().PaddingTop(14).LineHorizontal(1).LineColor(Colors.Grey.Lighten1);
        });
    }

    private static void ComposeContent(IContainer container, OrderInvoiceDocumentData data)
    {
        container.PaddingVertical(16).Column(column =>
        {
            column.Spacing(18);

            column.Item().Element(customer => ComposeCustomerSection(customer, data));
            column.Item().Element(table => ComposeItemsTable(table, data));
            column.Item().AlignRight().Width(250).Element(totals => ComposeTotalsSection(totals, data));

            if (!string.IsNullOrWhiteSpace(data.Notes))
            {
                column.Item().Element(notes => ComposeNotesSection(notes, data.Notes));
            }
        });
    }

    private static void ComposeCustomerSection(IContainer container, OrderInvoiceDocumentData data)
    {
        container.Row(row =>
        {
            row.RelativeItem().Column(left =>
            {
                left.Item().Text("BILLED & SHIPPED TO")
                    .FontSize(8)
                    .SemiBold()
                    .FontColor(Colors.Grey.Darken1);

                left.Item().PaddingTop(4).Text(data.CustomerName)
                    .FontSize(11)
                    .SemiBold()
                    .FontColor(Colors.Grey.Darken4);

                left.Item().Text(data.CustomerPhone);

                if (!string.IsNullOrWhiteSpace(data.CustomerEmail))
                {
                    left.Item().Text(data.CustomerEmail);
                }

                left.Item().PaddingTop(2).Text(data.ShippingAddress);
            });

            row.ConstantItem(180).AlignRight().Column(right =>
            {
                right.Item().Text("ORDER SUMMARY")
                    .FontSize(8)
                    .SemiBold()
                    .FontColor(Colors.Grey.Darken1);

                right.Item().PaddingTop(4).Text($"Order #: {data.OrderNumber}");
                right.Item().Text($"Currency: {data.Currency}");

                if (!string.IsNullOrWhiteSpace(data.ShippingMethodName))
                {
                    right.Item().Text($"Shipping: {data.ShippingMethodName}");
                }
            });
        });
    }

    private static void ComposeItemsTable(IContainer container, OrderInvoiceDocumentData data)
    {
        container.Table(table =>
        {
            table.ColumnsDefinition(columns =>
            {
                columns.RelativeColumn(4);
                columns.RelativeColumn(2);
                columns.ConstantColumn(50);
                columns.ConstantColumn(80);
                columns.ConstantColumn(85);
            });

            table.Header(header =>
            {
                header.Cell().Element(HeaderCellStyle).Text("Item");
                header.Cell().Element(HeaderCellStyle).Text("SKU");
                header.Cell().Element(HeaderCellStyle).AlignRight().Text("Qty");
                header.Cell().Element(HeaderCellStyle).AlignRight().Text("Unit Price");
                header.Cell().Element(HeaderCellStyle).AlignRight().Text("Line Total");
            });

            foreach (var item in data.Items)
            {
                table.Cell().Element(BodyCellStyle).Column(col =>
                {
                    col.Item().Text(item.Title).SemiBold().FontColor(Colors.Grey.Darken4);

                    if (!string.IsNullOrWhiteSpace(item.VariantName))
                    {
                        col.Item().Text(item.VariantName)
                            .FontSize(8.5f)
                            .FontColor(Colors.Grey.Darken1);
                    }
                });

                table.Cell().Element(BodyCellStyle).Text(item.Sku)
                    .FontColor(Colors.Grey.Darken2);

                table.Cell().Element(BodyCellStyle).AlignRight()
                    .Text(item.Quantity.ToString(CultureInfo.InvariantCulture));

                table.Cell().Element(BodyCellStyle).AlignRight()
                    .Text(FormatAmount(item.UnitPrice, data.Currency));

                table.Cell().Element(BodyCellStyle).AlignRight()
                    .Text(FormatAmount(item.LineTotal, data.Currency))
                    .SemiBold();
            }
        });
    }

    private static void ComposeTotalsSection(IContainer container, OrderInvoiceDocumentData data)
    {
        container.Column(column =>
        {
            column.Spacing(5);

            ComposeTotalRow(column, "Subtotal", FormatAmount(data.SubtotalAmount, data.Currency));

            if (data.DiscountAmount > 0m)
            {
                var discountLabel = string.IsNullOrWhiteSpace(data.CouponCode)
                    ? "Discount"
                    : $"Discount ({data.CouponCode})";

                ComposeTotalRow(
                    column,
                    discountLabel,
                    $"-{FormatAmount(data.DiscountAmount, data.Currency)}");
            }

            var shippingLabel = string.IsNullOrWhiteSpace(data.ShippingMethodName)
                ? "Shipping"
                : $"Shipping ({data.ShippingMethodName})";

            ComposeTotalRow(column, shippingLabel, FormatAmount(data.ShippingFee, data.Currency));

            column.Item().PaddingTop(4).LineHorizontal(1).LineColor(Colors.Grey.Darken2);

            column.Item().PaddingTop(4).Row(row =>
            {
                row.RelativeItem().Text("Grand Total")
                    .FontSize(11)
                    .SemiBold()
                    .FontColor(Colors.Grey.Darken4);

                row.ConstantItem(110).AlignRight().Text(FormatAmount(data.TotalAmount, data.Currency))
                    .FontSize(11)
                    .SemiBold()
                    .FontColor(Colors.Grey.Darken4);
            });
        });
    }

    private static void ComposeTotalRow(ColumnDescriptor column, string label, string value)
    {
        column.Item().Row(row =>
        {
            row.RelativeItem().Text(label).FontColor(Colors.Grey.Darken2);
            row.ConstantItem(110).AlignRight().Text(value);
        });
    }

    private static void ComposeNotesSection(IContainer container, string notes)
    {
        container.Background(Colors.Grey.Lighten4)
            .Border(1)
            .BorderColor(Colors.Grey.Lighten2)
            .Padding(10)
            .Column(column =>
            {
                column.Item().Text("NOTES")
                    .FontSize(8)
                    .SemiBold()
                    .FontColor(Colors.Grey.Darken1);

                column.Item().PaddingTop(4).Text(notes);
            });
    }

    private static void ComposeFooter(IContainer container, OrderInvoiceDocumentData data)
    {
        container.Column(column =>
        {
            column.Item().LineHorizontal(0.5f).LineColor(Colors.Grey.Lighten1);
            column.Item().PaddingTop(6).Row(row =>
            {
                row.RelativeItem().Text($"{data.StoreName} · INV-{data.OrderNumber}")
                    .FontSize(8)
                    .FontColor(Colors.Grey.Darken1);

                row.ConstantItem(100).AlignRight().Text(text =>
                {
                    text.DefaultTextStyle(style => style.FontSize(8).FontColor(Colors.Grey.Darken1));
                    text.Span("Page ");
                    text.CurrentPageNumber();
                    text.Span(" of ");
                    text.TotalPages();
                });
            });
        });
    }

    private static IContainer HeaderCellStyle(IContainer container)
    {
        return container
            .Background(Colors.Grey.Lighten3)
            .BorderBottom(1)
            .BorderColor(Colors.Grey.Darken1)
            .PaddingVertical(6)
            .PaddingHorizontal(6)
            .DefaultTextStyle(style => style.FontSize(8.5f).SemiBold().FontColor(Colors.Grey.Darken4));
    }

    private static IContainer BodyCellStyle(IContainer container)
    {
        return container
            .BorderBottom(0.5f)
            .BorderColor(Colors.Grey.Lighten2)
            .PaddingVertical(7)
            .PaddingHorizontal(6);
    }

    private static string FormatAmount(decimal amount, string currency)
    {
        return $"{currency} {amount.ToString("N2", CultureInfo.InvariantCulture)}";
    }
}
