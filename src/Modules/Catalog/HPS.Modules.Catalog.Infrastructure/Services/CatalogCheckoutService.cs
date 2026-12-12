using System.Text.Json;
using System.Text.Json.Serialization;
using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Domain.Enums;
using HPS.Modules.Catalog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Catalog.Infrastructure.Services;

public sealed class CatalogCheckoutService(CatalogDbContext dbContext) : ICatalogCheckoutService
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

        var requestedIds = productQuantities.Keys.ToArray();

        var products = await dbContext.Products
            .Where(p => p.TenantId == tenantId
                && requestedIds.Contains(p.Id)
                && p.Status == ProductStatus.Active)
            .ToListAsync(cancellationToken);

        var productsById = products.ToDictionary(p => p.Id);

        foreach (var (productId, quantity) in productQuantities)
        {
            if (!productsById.TryGetValue(productId, out var product))
            {
                return Result.Failure(Error.NotFound(
                    ProductNotFoundOrInactiveCode,
                    $"Product '{productId}' was not found or is no longer active."));
            }

            var deductResult = product.DeductStock(quantity);
            if (deductResult.IsFailure)
            {
                return Result.Failure(Error.Validation(
                    InsufficientStockCode,
                    deductResult.Error.Description));
            }
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success();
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
