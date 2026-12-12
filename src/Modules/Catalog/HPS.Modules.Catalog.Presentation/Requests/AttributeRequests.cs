using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Presentation.Requests;

public sealed record CreateAttributeDefinitionRequest(
    string Key,
    string DisplayName,
    CatalogAttributeDataType DataType,
    string? Unit,
    IReadOnlyList<AttributeOptionDto>? Options,
    RangeBoundsDto? RangeBounds,
    IReadOnlyList<string>? CategoryScope,
    bool IsFilterable,
    bool IsSearchable,
    bool IsRequired);

public sealed record UpdateAttributeDefinitionRequest(
    string DisplayName,
    CatalogAttributeDataType DataType,
    string? Unit,
    IReadOnlyList<AttributeOptionDto>? Options,
    RangeBoundsDto? RangeBounds,
    IReadOnlyList<string>? CategoryScope,
    bool IsFilterable,
    bool IsSearchable,
    bool IsRequired);
