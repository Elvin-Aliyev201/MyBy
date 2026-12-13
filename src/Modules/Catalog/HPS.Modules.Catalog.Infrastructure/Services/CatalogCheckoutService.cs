using System.Text.Json;
using System.Text.Json.Serialization;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Enums;
using HPS.Modules.Catalog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Catalog.Infrastructure.Services;

public sealed class CatalogCheckoutService(
    CatalogDbContext dbContext,
    IDateTimeProvider dateTimeProvider) : ICatalogCheckoutService
{
    private const string ProductNotFoundOrInactiveCode = "Orders.ProductNotFoundOrInactive";
    private const string InsufficientStockCode = "Orders.InsufficientStock";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public async Task<CheckoutProductSnapshot?> GetProductForCheckoutAsync(
        Guid tenantId,
        Guid productId,
        CancellationToken cancellationToken = default)
    {
        var product = await dbContext.Products
            .AsNoTracking()
            .Include(p => p.AttributeValues)
            .FirstOrDefaultAsync(
                p => p.TenantId == tenantId && p.Id == productId,
                cancellationToken);

        if (product is null)
        {
            return null;
        }

        var definitionsById = await LoadAttributeDefinitionsAsync(
            tenantId,
            product.AttributeValues.Select(v => v.AttributeDefinitionId),
            cancellationToken);

        return MapSnapshot(product, definitionsById);
    }

    public async Task<IReadOnlyDictionary<Guid, CheckoutProductSnapshot>> GetProductsForCheckoutAsync(
        Guid tenantId,
        IReadOnlyCollection<Guid> productIds,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(productIds);

        if (productIds.Count == 0)
        {
            return new Dictionary<Guid, CheckoutProductSnapshot>();
        }

        var distinctIds = productIds.Distinct().ToArray();

        var products = await dbContext.Products
            .AsNoTracking()
            .Include(p => p.AttributeValues)
            .Where(p => p.TenantId == tenantId && distinctIds.Contains(p.Id))
            .ToListAsync(cancellationToken);

        if (products.Count == 0)
        {
            return new Dictionary<Guid, CheckoutProductSnapshot>();
        }

        var definitionsById = await LoadAttributeDefinitionsAsync(
            tenantId,
            products.SelectMany(p => p.AttributeValues).Select(v => v.AttributeDefinitionId),
            cancellationToken);

        return products.ToDictionary(
            p => p.Id,
            p => MapSnapshot(p, definitionsById));
    }

    public async Task<Result> ReserveStockAsync(
        Guid tenantId,
        IReadOnlyDictionary<Guid, int> productQuantities,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(productQuantities);

        if (productQuantities.Count == 0)
        {
            return Result.Success();
        }

        foreach (var (productId, quantity) in productQuantities)
        {
            if (quantity <= 0)
            {
                return Result.Failure(Error.Validation(
                    InsufficientStockCode,
                    $"Requested quantity for product '{productId}' must be greater than zero."));
            }
        }

        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);
        var utcNow = dateTimeProvider.UtcNow;

        foreach (var (productId, quantity) in productQuantities.OrderBy(kvp => kvp.Key))
        {
            var affected = await dbContext.Database.ExecuteSqlInterpolatedAsync(
                $"""
                UPDATE [catalog].[Products]
                SET [StockQuantity] = [StockQuantity] - {quantity}, [UpdatedAtUtc] = {utcNow}
                WHERE [TenantId] = {tenantId} AND [Id] = {productId} AND [Status] = 'Active' AND [StockQuantity] >= {quantity}
                """,
                cancellationToken);

            if (affected == 0)
            {
                await transaction.RollbackAsync(cancellationToken);

                var product = await dbContext.Products
                    .AsNoTracking()
                    .Where(p => p.TenantId == tenantId && p.Id == productId)
                    .Select(p => new { p.Status, p.Sku, p.StockQuantity })
                    .FirstOrDefaultAsync(cancellationToken);

                if (product is null || product.Status != ProductStatus.Active)
                {
                    return Result.Failure(Error.NotFound(
                        ProductNotFoundOrInactiveCode,
                        $"Product '{productId}' was not found or is no longer active."));
                }

                return Result.Failure(Error.Validation(
                    InsufficientStockCode,
                    $"Insufficient stock for product '{product.Sku}'. Requested: {quantity}, Available: {product.StockQuantity}."));
            }
        }

        await transaction.CommitAsync(cancellationToken);
        return Result.Success();
    }

    public async Task ReleaseStockAsync(
        Guid tenantId,
        IReadOnlyDictionary<Guid, int> productQuantities,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(productQuantities);

        var entriesToRelease = productQuantities
            .Where(kvp => kvp.Value > 0)
            .OrderBy(kvp => kvp.Key)
            .ToList();

        if (entriesToRelease.Count == 0)
        {
            return;
        }

        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);
        var utcNow = dateTimeProvider.UtcNow;

        foreach (var (productId, quantity) in entriesToRelease)
        {
            await dbContext.Database.ExecuteSqlInterpolatedAsync(
                $"""
                UPDATE [catalog].[Products]
                SET [StockQuantity] = [StockQuantity] + {quantity}, [UpdatedAtUtc] = {utcNow}
                WHERE [TenantId] = {tenantId} AND [Id] = {productId}
                """,
                cancellationToken);
        }

        await transaction.CommitAsync(cancellationToken);
    }

    private async Task<IReadOnlyDictionary<Guid, AttributeDefinitionSnapshot>> LoadAttributeDefinitionsAsync(
        Guid tenantId,
        IEnumerable<Guid> definitionIds,
        CancellationToken cancellationToken)
    {
        var distinctDefinitionIds = definitionIds.Distinct().ToArray();
        if (distinctDefinitionIds.Length == 0)
        {
            return new Dictionary<Guid, AttributeDefinitionSnapshot>();
        }

        var definitions = await dbContext.ProductAttributeDefinitions
            .AsNoTracking()
            .Where(a => a.TenantId == tenantId && distinctDefinitionIds.Contains(a.Id))
            .Select(a => new AttributeDefinitionSnapshot(
                a.Id,
                a.Key,
                a.DisplayName,
                a.Unit,
                a.DataType))
            .ToListAsync(cancellationToken);

        return definitions.ToDictionary(d => d.Id);
    }

    private static CheckoutProductSnapshot MapSnapshot(
        Product product,
        IReadOnlyDictionary<Guid, AttributeDefinitionSnapshot> definitionsById)
    {
        var attributes = new List<AttributeValueSnapshot>(product.AttributeValues.Count);

        foreach (var value in product.AttributeValues)
        {
            if (!definitionsById.TryGetValue(value.AttributeDefinitionId, out var definition))
            {
                continue;
            }

            attributes.Add(new AttributeValueSnapshot(
                definition.Key,
                definition.DisplayName,
                definition.Unit,
                MapDataType(definition.DataType),
                value.ValueText,
                value.ValueNumber,
                value.ValueBoolean,
                DeserializeStringArray(value.ValueArrayJson)));
        }

        var orderedAttributes = attributes
            .OrderBy(a => a.Key, StringComparer.Ordinal)
            .ToList();

        var attributesSnapshotJson = JsonSerializer.Serialize(orderedAttributes, JsonOptions);

        return new CheckoutProductSnapshot(
            product.Id,
            product.TenantId,
            product.Sku,
            product.Title,
            product.Price,
            product.Currency,
            product.StockQuantity,
            product.Status == ProductStatus.Active,
            attributesSnapshotJson);
    }

    private static string MapDataType(CatalogAttributeDataType dataType) =>
        dataType switch
        {
            CatalogAttributeDataType.Select => "select",
            CatalogAttributeDataType.MultiSelect => "multi-select",
            CatalogAttributeDataType.Range => "range",
            CatalogAttributeDataType.Boolean => "boolean",
            CatalogAttributeDataType.Text => "text",
            _ => "text"
        };

    private static string[]? DeserializeStringArray(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return null;
        }

        try
        {
            return JsonSerializer.Deserialize<string[]>(json, JsonOptions);
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private sealed record AttributeDefinitionSnapshot(
        Guid Id,
        string Key,
        string DisplayName,
        string? Unit,
        CatalogAttributeDataType DataType);

    private sealed record AttributeValueSnapshot(
        string Key,
        string DisplayName,
        string? Unit,
        string DataType,
        string? ValueText,
        decimal? ValueNumber,
        bool? ValueBoolean,
        string[]? ValueArray);
}
