using HPS.BuildingBlocks.Domain.Primitives;

namespace HPS.Modules.Catalog.Domain.Entities;

public sealed class ProductAttributeValue : Entity
{
    private ProductAttributeValue()
    {
    }

    private ProductAttributeValue(
        Guid id,
        Guid tenantId,
        Guid productId,
        Guid attributeDefinitionId,
        string? valueText,
        decimal? valueNumber,
        bool? valueBoolean,
        string? valueArrayJson)
        : base(id)
    {
        TenantId = tenantId;
        ProductId = productId;
        AttributeDefinitionId = attributeDefinitionId;
        ValueText = valueText;
        ValueNumber = valueNumber;
        ValueBoolean = valueBoolean;
        ValueArrayJson = valueArrayJson;
    }

    public Guid TenantId { get; private set; }
    public Guid ProductId { get; private set; }
    public Guid AttributeDefinitionId { get; private set; }
    public string? ValueText { get; private set; }
    public decimal? ValueNumber { get; private set; }
    public bool? ValueBoolean { get; private set; }
    public string? ValueArrayJson { get; private set; }

    public static ProductAttributeValue CreateText(
        Guid tenantId,
        Guid productId,
        Guid attributeDefinitionId,
        string valueText)
    {
        ValidateKeys(tenantId, productId, attributeDefinitionId);
        ArgumentException.ThrowIfNullOrWhiteSpace(valueText);

        return new ProductAttributeValue(
            Guid.NewGuid(),
            tenantId,
            productId,
            attributeDefinitionId,
            valueText.Trim(),
            null,
            null,
            null);
    }

    public static ProductAttributeValue CreateSelect(
        Guid tenantId,
        Guid productId,
        Guid attributeDefinitionId,
        string valueText)
    {
        ValidateKeys(tenantId, productId, attributeDefinitionId);
        ArgumentException.ThrowIfNullOrWhiteSpace(valueText);

        return new ProductAttributeValue(
            Guid.NewGuid(),
            tenantId,
            productId,
            attributeDefinitionId,
            valueText.Trim(),
            null,
            null,
            null);
    }

    public static ProductAttributeValue CreateMultiSelect(
        Guid tenantId,
        Guid productId,
        Guid attributeDefinitionId,
        string valueArrayJson)
    {
        ValidateKeys(tenantId, productId, attributeDefinitionId);
        ArgumentException.ThrowIfNullOrWhiteSpace(valueArrayJson);

        return new ProductAttributeValue(
            Guid.NewGuid(),
            tenantId,
            productId,
            attributeDefinitionId,
            null,
            null,
            null,
            valueArrayJson);
    }

    public static ProductAttributeValue CreateRange(
        Guid tenantId,
        Guid productId,
        Guid attributeDefinitionId,
        decimal valueNumber)
    {
        ValidateKeys(tenantId, productId, attributeDefinitionId);

        return new ProductAttributeValue(
            Guid.NewGuid(),
            tenantId,
            productId,
            attributeDefinitionId,
            null,
            valueNumber,
            null,
            null);
    }

    public static ProductAttributeValue CreateBoolean(
        Guid tenantId,
        Guid productId,
        Guid attributeDefinitionId,
        bool valueBoolean)
    {
        ValidateKeys(tenantId, productId, attributeDefinitionId);

        return new ProductAttributeValue(
            Guid.NewGuid(),
            tenantId,
            productId,
            attributeDefinitionId,
            null,
            null,
            valueBoolean,
            null);
    }

    internal void UpdateFrom(ProductAttributeValue source)
    {
        ArgumentNullException.ThrowIfNull(source);

        ValueText = source.ValueText;
        ValueNumber = source.ValueNumber;
        ValueBoolean = source.ValueBoolean;
        ValueArrayJson = source.ValueArrayJson;
    }

    private static void ValidateKeys(Guid tenantId, Guid productId, Guid attributeDefinitionId)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        if (productId == Guid.Empty)
        {
            throw new ArgumentException("Product id cannot be empty.", nameof(productId));
        }

        if (attributeDefinitionId == Guid.Empty)
        {
            throw new ArgumentException("Attribute definition id cannot be empty.", nameof(attributeDefinitionId));
        }
    }
}
