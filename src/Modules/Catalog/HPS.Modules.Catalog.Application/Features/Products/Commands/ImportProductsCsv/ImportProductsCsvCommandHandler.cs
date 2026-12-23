using System.Globalization;
using System.Text.RegularExpressions;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Application.Features.Products.Common;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Enums;
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Products.Commands.ImportProductsCsv;

public sealed class ImportProductsCsvCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICategoryRepository categoryRepository,
    IProductRepository productRepository,
    ITenantAuditLogger auditLogger,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<ImportProductsCsvCommand, ProductCsvImportResponse>
{
    private const int MaxErrors = 50;
    private const decimal MaxDecimalPrice = 9_999_999_999_999_999.99m;
    private const string DefaultCurrency = "USD";
    private const string AuditActionCsvImported = "product.csv_imported";
    private const string AuditEntityProduct = "Product";

    public async Task<Result<ProductCsvImportResponse>> HandleAsync(
        ImportProductsCsvCommand command,
        CancellationToken cancellationToken)
    {
        var tenantResult = await CatalogTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            command.TenantId,
            cancellationToken,
            TenantPermissions.CatalogManage);
        if (tenantResult.IsFailure)
        {
            return tenantResult.Error;
        }

        var parseResult = ProductCsvHelper.ParseCsv(command.CsvContent);
        if (!parseResult.IsValid)
        {
            return CatalogErrors.CsvInvalidFormat(parseResult.ErrorMessage!);
        }

        if (parseResult.Rows.Count == 0)
        {
            return CatalogErrors.CsvInvalidFormat("CSV content must contain a header row.");
        }

        var headerMap = BuildHeaderMap(parseResult.Rows[0]);
        if (!headerMap.ContainsKey(ProductCsvHelper.SkuColumn)
            || !headerMap.ContainsKey(ProductCsvHelper.TitleColumn)
            || !headerMap.ContainsKey(ProductCsvHelper.PriceColumn))
        {
            return CatalogErrors.CsvInvalidFormat(
                "CSV header must include 'Sku', 'Title', and 'Price' columns.");
        }

        var columns = new CsvHeaderColumns(
            HasSlug: headerMap.ContainsKey(ProductCsvHelper.SlugColumn),
            HasCategory: headerMap.ContainsKey(ProductCsvHelper.CategorySlugColumn),
            HasCompareAtPrice: headerMap.ContainsKey(ProductCsvHelper.CompareAtPriceColumn),
            HasCurrency: headerMap.ContainsKey(ProductCsvHelper.CurrencyColumn),
            HasStockQuantity: headerMap.ContainsKey(ProductCsvHelper.StockQuantityColumn),
            HasDescription: headerMap.ContainsKey(ProductCsvHelper.DescriptionColumn));

        var categories = await categoryRepository.GetByTenantAsync(command.TenantId, cancellationToken);
        var categoriesBySlug = new Dictionary<string, Category>(StringComparer.OrdinalIgnoreCase);
        foreach (var category in categories)
        {
            categoriesBySlug.TryAdd(category.Slug, category);
        }

        var firstActiveCategory = categories.FirstOrDefault(c => c.IsActive);

        var skuColumnIndex = headerMap[ProductCsvHelper.SkuColumn];
        var candidateSkus = parseResult.Rows
            .Skip(1)
            .Select(row => skuColumnIndex < row.Count
                ? UnescapeExportedFormulaGuard(row[skuColumnIndex].Trim())
                : string.Empty)
            .Where(sku => !string.IsNullOrEmpty(sku))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToArray();

        var existingProductsBySku = await productRepository.GetByTenantSkusAsync(
            command.TenantId,
            candidateSkus,
            cancellationToken);

        var productsBySku = new Dictionary<string, Product>(existingProductsBySku, StringComparer.OrdinalIgnoreCase);

        var allExistingProducts = await productRepository.GetAllByTenantAsNoTrackingAsync(
            command.TenantId,
            cancellationToken);
        var slugToProductId = new Dictionary<string, Guid>(StringComparer.OrdinalIgnoreCase);
        foreach (var existing in allExistingProducts)
        {
            slugToProductId[existing.NormalizedSlug] = existing.Id;
        }

        var createdCount = 0;
        var updatedCount = 0;
        var skippedCount = 0;
        var errors = new List<string>();
        var seenSkusInCsv = new HashSet<string>(StringComparer.Ordinal);

        for (var i = 1; i < parseResult.Rows.Count; i++)
        {
            var rowNumber = i + 1;
            var row = parseResult.Rows[i];

            if (!TryParseRow(
                row,
                rowNumber,
                headerMap,
                columns,
                categoriesBySlug,
                firstActiveCategory,
                out var parsedRow,
                out var rowError))
            {
                skippedCount++;
                AddError(errors, rowError!);
                continue;
            }

            var normalizedSku = parsedRow!.Sku.ToUpperInvariant();
            if (!seenSkusInCsv.Add(normalizedSku))
            {
                skippedCount++;
                AddError(errors, $"Row {rowNumber}: Duplicate SKU '{parsedRow.Sku}' in CSV.");
                continue;
            }

            if (productsBySku.TryGetValue(normalizedSku, out var existingProduct))
            {
                if (!command.UpdateExistingBySku)
                {
                    skippedCount++;
                    AddError(errors, $"Row {rowNumber}: Product with SKU '{parsedRow.Sku}' already exists.");
                    continue;
                }

                var targetSlug = columns.HasSlug ? parsedRow.Slug! : existingProduct.Slug;
                var targetNormalizedSlug = targetSlug.ToUpperInvariant();

                if (slugToProductId.TryGetValue(targetNormalizedSlug, out var ownerProductId)
                    && ownerProductId != existingProduct.Id)
                {
                    skippedCount++;
                    AddError(errors, $"Row {rowNumber}: Slug '{targetSlug}' is already used by another product.");
                    continue;
                }

                var targetCategoryId = columns.HasCategory ? parsedRow.CategoryId!.Value : existingProduct.CategoryId;
                var targetCompareAtPrice = columns.HasCompareAtPrice ? parsedRow.CompareAtPrice : existingProduct.CompareAtPrice;
                var targetCurrency = columns.HasCurrency ? parsedRow.Currency! : existingProduct.Currency;
                var targetStockQuantity = columns.HasStockQuantity ? parsedRow.StockQuantity!.Value : existingProduct.StockQuantity;
                var targetDescription = columns.HasDescription ? parsedRow.Description : existingProduct.Description;

                var previousNormalizedSlug = existingProduct.NormalizedSlug;

                existingProduct.UpdateDetails(
                    targetCategoryId,
                    parsedRow.Sku,
                    parsedRow.Title,
                    targetSlug,
                    targetDescription,
                    parsedRow.Price,
                    targetCurrency,
                    targetStockQuantity,
                    existingProduct.ImageUrlsJson,
                    targetCompareAtPrice);

                if (parsedRow.Status.HasValue)
                {
                    existingProduct.SetStatus(parsedRow.Status.Value);
                }

                if (!string.Equals(previousNormalizedSlug, existingProduct.NormalizedSlug, StringComparison.OrdinalIgnoreCase))
                {
                    slugToProductId.Remove(previousNormalizedSlug);
                }

                slugToProductId[existingProduct.NormalizedSlug] = existingProduct.Id;
                updatedCount++;
            }
            else
            {
                var targetSlug = columns.HasSlug
                    ? parsedRow.Slug!
                    : GenerateFallbackSlug(parsedRow.Title, parsedRow.Sku);

                if (!columns.HasSlug && !IsValidSlug(targetSlug))
                {
                    skippedCount++;
                    AddError(errors, $"Row {rowNumber}: Slug '{targetSlug}' is invalid.");
                    continue;
                }

                var targetCategoryId = columns.HasCategory
                    ? parsedRow.CategoryId
                    : firstActiveCategory?.Id;

                if (!targetCategoryId.HasValue)
                {
                    skippedCount++;
                    AddError(errors, $"Row {rowNumber}: CategorySlug is empty and no active category exists in this store.");
                    continue;
                }

                var targetNormalizedSlug = targetSlug.ToUpperInvariant();
                if (slugToProductId.ContainsKey(targetNormalizedSlug))
                {
                    skippedCount++;
                    AddError(errors, $"Row {rowNumber}: Slug '{targetSlug}' is already used by another product.");
                    continue;
                }

                var created = Product.Create(
                    command.TenantId,
                    targetCategoryId.Value,
                    parsedRow.Sku,
                    parsedRow.Title,
                    targetSlug,
                    columns.HasDescription ? parsedRow.Description : null,
                    parsedRow.Price,
                    columns.HasCurrency ? parsedRow.Currency! : DefaultCurrency,
                    columns.HasStockQuantity ? parsedRow.StockQuantity!.Value : 0,
                    imageUrlsJson: null,
                    status: parsedRow.Status ?? ProductStatus.Draft,
                    compareAtPrice: columns.HasCompareAtPrice ? parsedRow.CompareAtPrice : null);

                productRepository.Add(created);
                productsBySku[created.NormalizedSku] = created;
                slugToProductId[created.NormalizedSlug] = created.Id;
                createdCount++;
            }
        }

        if (createdCount > 0 || updatedCount > 0)
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
            await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);
        }

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                command.TenantId,
                actorUserId,
                AuditActionCsvImported,
                AuditEntityProduct,
                null,
                $"Created={createdCount}, Updated={updatedCount}, Skipped={skippedCount}",
                cancellationToken);
        }

        return new ProductCsvImportResponse(createdCount, updatedCount, skippedCount, errors);
    }

    private static Dictionary<string, int> BuildHeaderMap(IReadOnlyList<string> headerRow)
    {
        var map = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        for (var i = 0; i < headerRow.Count; i++)
        {
            var header = headerRow[i].Trim();
            if (!string.IsNullOrEmpty(header))
            {
                map.TryAdd(header, i);
            }
        }

        return map;
    }

    private static bool TryParseRow(
        IReadOnlyList<string> row,
        int rowNumber,
        IReadOnlyDictionary<string, int> headerMap,
        CsvHeaderColumns columns,
        IReadOnlyDictionary<string, Category> categoriesBySlug,
        Category? firstActiveCategory,
        out ParsedCsvProductRow? parsedRow,
        out string? error)
    {
        parsedRow = null;
        error = null;

        var sku = UnescapeExportedFormulaGuard(GetCell(row, headerMap, ProductCsvHelper.SkuColumn).Trim());
        if (string.IsNullOrEmpty(sku) || sku.Length > CatalogApplicationConstants.SkuMaxLength)
        {
            error = $"Row {rowNumber}: Sku is required and must be at most {CatalogApplicationConstants.SkuMaxLength} characters.";
            return false;
        }

        var title = UnescapeExportedFormulaGuard(GetCell(row, headerMap, ProductCsvHelper.TitleColumn).Trim());
        if (string.IsNullOrEmpty(title) || title.Length > CatalogApplicationConstants.TitleMaxLength)
        {
            error = $"Row {rowNumber}: Title is required and must be at most {CatalogApplicationConstants.TitleMaxLength} characters.";
            return false;
        }

        string? slug = null;
        if (columns.HasSlug)
        {
            var rawSlug = GetCell(row, headerMap, ProductCsvHelper.SlugColumn).Trim().ToLowerInvariant();
            slug = string.IsNullOrEmpty(rawSlug)
                ? GenerateFallbackSlug(title, sku)
                : rawSlug;

            if (!IsValidSlug(slug))
            {
                error = $"Row {rowNumber}: Slug '{slug}' is invalid.";
                return false;
            }
        }

        Guid? categoryId = null;
        if (columns.HasCategory)
        {
            var categorySlug = GetCell(row, headerMap, ProductCsvHelper.CategorySlugColumn).Trim();
            Category? resolvedCategory;
            if (string.IsNullOrEmpty(categorySlug))
            {
                resolvedCategory = firstActiveCategory;
                if (resolvedCategory is null)
                {
                    error = $"Row {rowNumber}: CategorySlug is empty and no active category exists in this store.";
                    return false;
                }
            }
            else if (!categoriesBySlug.TryGetValue(categorySlug, out resolvedCategory))
            {
                error = $"Row {rowNumber}: CategorySlug '{categorySlug}' was not found in this store.";
                return false;
            }

            categoryId = resolvedCategory.Id;
        }

        var rawPrice = GetCell(row, headerMap, ProductCsvHelper.PriceColumn).Trim();
        if (!decimal.TryParse(rawPrice, NumberStyles.Number, CultureInfo.InvariantCulture, out var price) || price <= 0m)
        {
            error = $"Row {rowNumber}: Price '{rawPrice}' must be a positive number.";
            return false;
        }

        price = Math.Round(price, 2, MidpointRounding.AwayFromZero);
        if (price <= 0m || price > MaxDecimalPrice)
        {
            error = $"Row {rowNumber}: Price '{rawPrice}' must be greater than zero and at most {MaxDecimalPrice}.";
            return false;
        }

        decimal? compareAtPrice = null;
        if (columns.HasCompareAtPrice)
        {
            var rawCompareAtPrice = GetCell(row, headerMap, ProductCsvHelper.CompareAtPriceColumn).Trim();
            if (!string.IsNullOrEmpty(rawCompareAtPrice))
            {
                if (!decimal.TryParse(rawCompareAtPrice, NumberStyles.Number, CultureInfo.InvariantCulture, out var parsedCompareAt)
                    || parsedCompareAt < 0m)
                {
                    error = $"Row {rowNumber}: CompareAtPrice '{rawCompareAtPrice}' must be a non-negative number.";
                    return false;
                }

                var roundedCompareAt = Math.Round(parsedCompareAt, 2, MidpointRounding.AwayFromZero);
                if (roundedCompareAt > MaxDecimalPrice)
                {
                    error = $"Row {rowNumber}: CompareAtPrice '{rawCompareAtPrice}' must be at most {MaxDecimalPrice}.";
                    return false;
                }

                compareAtPrice = roundedCompareAt;
            }
        }

        string? currency = null;
        if (columns.HasCurrency)
        {
            var rawCurrency = GetCell(row, headerMap, ProductCsvHelper.CurrencyColumn).Trim().ToUpperInvariant();
            currency = string.IsNullOrEmpty(rawCurrency) ? DefaultCurrency : rawCurrency;
            if (!Regex.IsMatch(currency, CatalogApplicationConstants.CurrencyPattern))
            {
                error = $"Row {rowNumber}: Currency '{currency}' must be a 3-letter uppercase ISO code.";
                return false;
            }
        }

        int? stockQuantity = null;
        if (columns.HasStockQuantity)
        {
            var rawStock = GetCell(row, headerMap, ProductCsvHelper.StockQuantityColumn).Trim();
            if (string.IsNullOrEmpty(rawStock))
            {
                stockQuantity = 0;
            }
            else
            {
                if (!int.TryParse(rawStock, NumberStyles.Integer, CultureInfo.InvariantCulture, out var parsedStock)
                    || parsedStock < 0)
                {
                    error = $"Row {rowNumber}: StockQuantity '{rawStock}' must be a non-negative integer.";
                    return false;
                }

                stockQuantity = parsedStock;
            }
        }

        ProductStatus? status = null;
        var rawStatus = GetCell(row, headerMap, ProductCsvHelper.StatusColumn).Trim();
        if (!string.IsNullOrEmpty(rawStatus))
        {
            if (!Enum.TryParse<ProductStatus>(rawStatus, ignoreCase: true, out var parsedStatus)
                || !Enum.IsDefined(parsedStatus))
            {
                error = $"Row {rowNumber}: Status '{rawStatus}' is invalid.";
                return false;
            }

            status = parsedStatus;
        }

        string? description = null;
        if (columns.HasDescription)
        {
            var rawDescription = UnescapeExportedFormulaGuard(GetCell(row, headerMap, ProductCsvHelper.DescriptionColumn).Trim());
            description = string.IsNullOrEmpty(rawDescription) ? null : rawDescription;
        }

        parsedRow = new ParsedCsvProductRow(
            sku,
            title,
            slug,
            categoryId,
            price,
            compareAtPrice,
            currency,
            stockQuantity,
            status,
            description);

        return true;
    }

    private static string GenerateFallbackSlug(string title, string sku)
    {
        var slug = ProductCsvHelper.Slugify(title);
        return string.IsNullOrEmpty(slug)
            ? ProductCsvHelper.Slugify(sku)
            : slug;
    }

    private static bool IsValidSlug(string slug) =>
        !string.IsNullOrEmpty(slug)
        && slug.Length <= CatalogApplicationConstants.SlugMaxLength
        && Regex.IsMatch(slug, CatalogApplicationConstants.SlugPattern);

    private static string UnescapeExportedFormulaGuard(string value) =>
        value.Length >= 2
        && value[0] == '\''
        && value[1] is '=' or '+' or '-' or '@' or '\t' or '\r'
            ? value[1..]
            : value;

    private static string GetCell(
        IReadOnlyList<string> row,
        IReadOnlyDictionary<string, int> headerMap,
        string columnName)
    {
        if (!headerMap.TryGetValue(columnName, out var index) || index >= row.Count)
        {
            return string.Empty;
        }

        return row[index];
    }

    private static void AddError(List<string> errors, string message)
    {
        if (errors.Count < MaxErrors)
        {
            errors.Add(message);
        }
    }

    private sealed record CsvHeaderColumns(
        bool HasSlug,
        bool HasCategory,
        bool HasCompareAtPrice,
        bool HasCurrency,
        bool HasStockQuantity,
        bool HasDescription);

    private sealed record ParsedCsvProductRow(
        string Sku,
        string Title,
        string? Slug,
        Guid? CategoryId,
        decimal Price,
        decimal? CompareAtPrice,
        string? Currency,
        int? StockQuantity,
        ProductStatus? Status,
        string? Description);
}
