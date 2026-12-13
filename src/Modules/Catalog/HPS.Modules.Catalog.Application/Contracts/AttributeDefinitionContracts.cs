using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Application.Contracts;

public sealed record AttributeOptionDto(
    string Value,
    string Label,
    IReadOnlyDictionary<string, string>? Meta = null);

public sealed record RangeBoundsDto(
    decimal Min,
    decimal Max,
    decimal Step);

public sealed record AttributeDefinitionResponse(
    Guid Id,
    Guid TenantId,
    string Key,
    string DisplayName,
    CatalogAttributeDataType DataType,
    string? Unit,
    IReadOnlyList<AttributeOptionDto>? Options,
    RangeBoundsDto? RangeBounds,
    IReadOnlyList<string>? CategoryScope,
    bool IsFilterable,
    bool IsSearchable,
    bool IsRequired,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);

public sealed record CreateAttributeDefinitionCommand(
    Guid TenantId,
    string Key,
    string DisplayName,
    CatalogAttributeDataType DataType,
    string? Unit,
    IReadOnlyList<AttributeOptionDto>? Options,
    RangeBoundsDto? RangeBounds,
    IReadOnlyList<string>? CategoryScope,
    bool IsFilterable,
    bool IsSearchable,
    bool IsRequired) : ICommand<AttributeDefinitionResponse>;

public sealed record UpdateAttributeDefinitionCommand(
    Guid TenantId,
    Guid AttributeDefinitionId,
    string DisplayName,
    CatalogAttributeDataType DataType,
    string? Unit,
    IReadOnlyList<AttributeOptionDto>? Options,
    RangeBoundsDto? RangeBounds,
    IReadOnlyList<string>? CategoryScope,
    bool IsFilterable,
    bool IsSearchable,
    bool IsRequired) : ICommand<AttributeDefinitionResponse>;

public sealed record DeleteAttributeDefinitionCommand(
    Guid TenantId,
    Guid AttributeDefinitionId) : ICommand;

public sealed record GetAttributeDefinitionsQuery(Guid TenantId) : IQuery<IReadOnlyList<AttributeDefinitionResponse>>;
