using HPS.BuildingBlocks.Domain.Primitives;
using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Domain.Entities;

public sealed class ProductAttributeDefinition : AggregateRoot, IAuditableEntity
{
    private ProductAttributeDefinition()
    {
    }

    private ProductAttributeDefinition(
        Guid id,
        Guid tenantId,
        string key,
        string displayName,
        CatalogAttributeDataType dataType,
        string? unit,
        string? optionsJson,
        string? rangeBoundsJson,
        string? categoryScopeJson,
        bool isFilterable,
        bool isSearchable,
        bool isRequired)
        : base(id)
    {
        TenantId = tenantId;
        Key = key.Trim().ToLowerInvariant();
        NormalizedKey = key.Trim().ToUpperInvariant();
        DisplayName = displayName.Trim();
        DataType = dataType;
        Unit = string.IsNullOrWhiteSpace(unit) ? null : unit.Trim();
        OptionsJson = optionsJson;
        RangeBoundsJson = rangeBoundsJson;
        CategoryScopeJson = categoryScopeJson;
        IsFilterable = isFilterable;
        IsSearchable = isSearchable;
        IsRequired = isRequired;
    }

    public Guid TenantId { get; private set; }
    public string Key { get; private set; } = string.Empty;
    public string NormalizedKey { get; private set; } = string.Empty;
    public string DisplayName { get; private set; } = string.Empty;
    public CatalogAttributeDataType DataType { get; private set; }
    public string? Unit { get; private set; }
    public string? OptionsJson { get; private set; }
    public string? RangeBoundsJson { get; private set; }
    public string? CategoryScopeJson { get; private set; }
    public bool IsFilterable { get; private set; }
    public bool IsSearchable { get; private set; }
    public bool IsRequired { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static ProductAttributeDefinition Create(
        Guid tenantId,
        string key,
        string displayName,
        CatalogAttributeDataType dataType,
        string? unit,
        string? optionsJson,
        string? rangeBoundsJson,
        string? categoryScopeJson,
        bool isFilterable,
        bool isSearchable,
        bool isRequired)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(key);
        ArgumentException.ThrowIfNullOrWhiteSpace(displayName);

        return new ProductAttributeDefinition(
            Guid.NewGuid(),
            tenantId,
            key,
            displayName,
            dataType,
            unit,
            optionsJson,
            rangeBoundsJson,
            categoryScopeJson,
            isFilterable,
            isSearchable,
            isRequired);
    }

    public void Update(
        string displayName,
        CatalogAttributeDataType dataType,
        string? unit,
        string? optionsJson,
        string? rangeBoundsJson,
        string? categoryScopeJson,
        bool isFilterable,
        bool isSearchable,
        bool isRequired)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(displayName);

        DisplayName = displayName.Trim();
        DataType = dataType;
        Unit = string.IsNullOrWhiteSpace(unit) ? null : unit.Trim();
        OptionsJson = optionsJson;
        RangeBoundsJson = rangeBoundsJson;
        CategoryScopeJson = categoryScopeJson;
        IsFilterable = isFilterable;
        IsSearchable = isSearchable;
        IsRequired = isRequired;
    }
}
