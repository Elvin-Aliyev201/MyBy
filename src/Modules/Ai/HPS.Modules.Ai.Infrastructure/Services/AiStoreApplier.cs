using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Domain.Enums;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;
using Microsoft.Extensions.Logging;

namespace HPS.Modules.Ai.Infrastructure.Services;

internal sealed class AiStoreApplier(
    ISender sender,
    IStoreConfigSerializer serializer,
    IStoreConfigValidator validator,
    ILayoutSlotRepository layoutSlotRepository,
    ILogger<AiStoreApplier> logger) : IAiStoreApplier
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        PropertyNameCaseInsensitive = true
    };

    public async Task<AiValidationResult> ValidateConfigJsonAsync(
        Guid tenantId,
        string configJson,
        CancellationToken cancellationToken = default)
    {
        var deserialized = serializer.Deserialize(configJson);
        if (deserialized.IsFailure)
        {
            var errors = new[] { deserialized.Error };
            return new AiValidationResult(
                false,
                [$"{deserialized.Error.Code}: {deserialized.Error.Description}"],
                serializer.SerializeErrors(errors));
        }

        var layoutSlots = await layoutSlotRepository.GetAllAsNoTrackingAsync(cancellationToken);
        var validationErrors = validator.Validate(tenantId, deserialized.Value, layoutSlots);

        if (validationErrors.Count == 0)
        {
            return new AiValidationResult(true, [], null);
        }

        return new AiValidationResult(
            false,
            validationErrors.Select(e => $"{e.Code}: {e.Description}").ToList(),
            serializer.SerializeErrors(validationErrors));
    }

    public async Task<string?> GetCurrentActiveConfigJsonAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        var result = await sender.SendAsync(new GetActiveTenantConfigQuery(tenantId), cancellationToken);
        return result.IsSuccess ? result.Value.ConfigJson : null;
    }

    public async Task<Result<AiApplyResult>> ApplyAsync(
        AiApplyRequest request,
        CancellationToken cancellationToken = default)
    {
        var targetTenantId = request.TenantId;
        var configJson = request.ConfigJson;
        string? appliedStoreSlug = null;

        if (!string.IsNullOrWhiteSpace(request.NewStoreName))
        {
            var storeName = request.NewStoreName.Trim();
            var baseSlug = SlugifyStoreName(storeName);
            var uniqueSlug = $"{baseSlug}-{Guid.NewGuid().ToString("N")[..5]}";

            var createTenantResult = await sender.SendAsync(
                new CreateTenantCommand(uniqueSlug, storeName),
                cancellationToken);

            if (createTenantResult.IsFailure)
            {
                return Result.Failure<AiApplyResult>(createTenantResult.Error);
            }

            targetTenantId = createTenantResult.Value.Id;
            appliedStoreSlug = createTenantResult.Value.Slug;
            configJson = RewriteStoreId(configJson, targetTenantId);
        }
        else
        {
            var myTenantsResult = await sender.SendAsync(new GetMyTenantsQuery(), cancellationToken);
            if (myTenantsResult.IsSuccess)
            {
                appliedStoreSlug = myTenantsResult.Value
                    .FirstOrDefault(t => t.Id == targetTenantId)
                    ?.Slug;
            }
        }

        var upsertResult = await sender.SendAsync(
            new UpsertDraftConfigCommand(targetTenantId, configJson),
            cancellationToken);

        if (upsertResult.IsFailure)
        {
            return Result.Failure<AiApplyResult>(upsertResult.Error);
        }

        var version = upsertResult.Value;

        var validateResult = await sender.SendAsync(
            new ValidateConfigVersionCommand(targetTenantId, version.Id),
            cancellationToken);

        if (validateResult.IsFailure)
        {
            return Result.Failure<AiApplyResult>(validateResult.Error);
        }

        version = validateResult.Value;
        var published = false;

        if (request.Publish)
        {
            var publishResult = await sender.SendAsync(
                new PublishConfigVersionCommand(targetTenantId, version.Id),
                cancellationToken);

            if (publishResult.IsFailure)
            {
                return Result.Failure<AiApplyResult>(publishResult.Error);
            }

            version = publishResult.Value;
            published = true;
        }

        var createdCategories = 0;
        var createdBrands = 0;
        var createdProducts = 0;
        var warnings = new List<string>();

        if (request.SeedDemoCatalog && !string.IsNullOrWhiteSpace(request.CatalogBlueprintJson))
        {
            var seedOutcome = await SeedCatalogBlueprintAsync(
                targetTenantId,
                request.CatalogBlueprintJson,
                warnings,
                cancellationToken);

            createdCategories = seedOutcome.Categories;
            createdBrands = seedOutcome.Brands;
            createdProducts = seedOutcome.Products;
        }

        return Result.Success(new AiApplyResult(
            version.Id,
            version.VersionNumber,
            published,
            createdCategories,
            createdBrands,
            createdProducts,
            warnings,
            targetTenantId,
            appliedStoreSlug));
    }

    private static string RewriteStoreId(string configJson, Guid newTenantId)
    {
        try
        {
            var node = JsonNode.Parse(configJson);
            if (node is JsonObject obj)
            {
                obj["storeId"] = newTenantId.ToString();
                return obj.ToJsonString();
            }
        }
        catch (JsonException)
        {
        }

        return configJson;
    }

    private static string SlugifyStoreName(string name)
    {
        var sb = new StringBuilder(name.Length);
        var prevDash = false;
        foreach (var ch in name.Trim().ToLowerInvariant())
        {
            var mapped = ch switch
            {
                'ə' => 'e',
                'ö' => 'o',
                'ü' => 'u',
                'ş' => 's',
                'ç' => 'c',
                'ğ' => 'g',
                'ı' => 'i',
                _ when ch is >= 'a' and <= 'z' or >= '0' and <= '9' => ch,
                _ => '-'
            };
            if (mapped == '-')
            {
                if (!prevDash && sb.Length > 0)
                {
                    sb.Append('-');
                    prevDash = true;
                }
            }
            else
            {
                sb.Append(mapped);
                prevDash = false;
            }
        }

        var slug = sb.ToString().Trim('-');
        if (slug.Length > 40)
        {
            slug = slug[..40].TrimEnd('-');
        }

        return string.IsNullOrWhiteSpace(slug) ? "store" : slug;
    }

    private async Task<(int Categories, int Brands, int Products)> SeedCatalogBlueprintAsync(
        Guid tenantId,
        string blueprintJson,
        List<string> warnings,
        CancellationToken cancellationToken)
    {
        CatalogBlueprint? blueprint;
        try
        {
            blueprint = JsonSerializer.Deserialize<CatalogBlueprint>(blueprintJson, JsonOptions);
        }
        catch (JsonException ex)
        {
            logger.LogWarning(ex, "Failed to parse AI catalog blueprint JSON.");
            warnings.Add("Catalog blueprint JSON could not be parsed; skipped demo catalog seeding.");
            return (0, 0, 0);
        }

        if (blueprint is null)
        {
            return (0, 0, 0);
        }

        var categoryMap = new Dictionary<string, Guid>(StringComparer.OrdinalIgnoreCase);
        var existingCategories = await sender.SendAsync(new GetCategoriesQuery(tenantId), cancellationToken);
        if (existingCategories.IsSuccess)
        {
            foreach (var existing in existingCategories.Value)
            {
                categoryMap[existing.Slug] = existing.Id;
            }
        }

        var createdCategories = 0;
        if (blueprint.Categories is not null)
        {
            var sortOrder = 0;
            foreach (var item in blueprint.Categories)
            {
                if (string.IsNullOrWhiteSpace(item.Slug) || string.IsNullOrWhiteSpace(item.Name))
                {
                    continue;
                }

                var slug = item.Slug.Trim().ToLowerInvariant();
                if (categoryMap.ContainsKey(slug))
                {
                    continue;
                }

                Guid? parentId = null;
                if (!string.IsNullOrWhiteSpace(item.ParentSlug) &&
                    categoryMap.TryGetValue(item.ParentSlug.Trim(), out var resolvedParentId))
                {
                    parentId = resolvedParentId;
                }

                var result = await sender.SendAsync(
                    new CreateCategoryCommand(
                        tenantId,
                        parentId,
                        slug,
                        item.Name.Trim(),
                        item.SortOrder ?? sortOrder++),
                    cancellationToken);

                if (result.IsSuccess)
                {
                    categoryMap[result.Value.Slug] = result.Value.Id;
                    createdCategories++;
                }
                else
                {
                    warnings.Add($"Skipped category '{slug}': {result.Error.Description}");
                }
            }
        }

        var createdBrands = 0;
        if (blueprint.Brands is not null)
        {
            var existingBrands = await sender.SendAsync(new GetBrandsQuery(tenantId), cancellationToken);
            var existingBrandSlugs = existingBrands.IsSuccess
                ? new HashSet<string>(existingBrands.Value.Select(b => b.Slug), StringComparer.OrdinalIgnoreCase)
                : new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            var sortOrder = 0;
            foreach (var item in blueprint.Brands)
            {
                if (string.IsNullOrWhiteSpace(item.Slug) || string.IsNullOrWhiteSpace(item.Name))
                {
                    continue;
                }

                var slug = item.Slug.Trim().ToLowerInvariant();
                if (existingBrandSlugs.Contains(slug))
                {
                    continue;
                }

                var result = await sender.SendAsync(
                    new CreateBrandCommand(
                        tenantId,
                        item.Name.Trim(),
                        slug,
                        item.LogoUrl,
                        item.SortOrder ?? sortOrder++),
                    cancellationToken);

                if (result.IsSuccess)
                {
                    existingBrandSlugs.Add(slug);
                    createdBrands++;
                }
                else
                {
                    warnings.Add($"Skipped brand '{slug}': {result.Error.Description}");
                }
            }
        }

        var createdProducts = 0;
        var productItems = blueprint.Products ?? blueprint.SampleProducts;
        if (productItems is not null && categoryMap.Count > 0)
        {
            var fallbackCategoryId = categoryMap.Values.First();
            foreach (var item in productItems)
            {
                if (string.IsNullOrWhiteSpace(item.Title))
                {
                    continue;
                }

                var slug = string.IsNullOrWhiteSpace(item.Slug)
                    ? SlugifyStoreName(item.Title)
                    : item.Slug.Trim().ToLowerInvariant();
                var sku = string.IsNullOrWhiteSpace(item.Sku)
                    ? $"AI-{slug.ToUpperInvariant()}"
                    : item.Sku.Trim();
                if (sku.Length > 64)
                {
                    sku = sku[..64];
                }

                var categoryId = !string.IsNullOrWhiteSpace(item.CategorySlug) &&
                    categoryMap.TryGetValue(item.CategorySlug.Trim(), out var resolvedCategoryId)
                    ? resolvedCategoryId
                    : fallbackCategoryId;

                var result = await sender.SendAsync(
                    new CreateProductCommand(
                        tenantId,
                        categoryId,
                        sku,
                        item.Title.Trim(),
                        slug,
                        item.Description,
                        item.Price > 0 ? item.Price : 19.99m,
                        string.IsNullOrWhiteSpace(item.Currency) ? "AZN" : item.Currency.Trim().ToUpperInvariant(),
                        item.StockQuantity >= 0 ? item.StockQuantity : 10,
                        item.ImageUrls,
                        [],
                        ProductStatus.Active,
                        item.CompareAtPrice),
                    cancellationToken);

                if (result.IsSuccess)
                {
                    createdProducts++;
                }
                else
                {
                    warnings.Add($"Skipped product '{slug}': {result.Error.Description}");
                }
            }
        }

        return (createdCategories, createdBrands, createdProducts);
    }

    private sealed record CatalogBlueprint(
        IReadOnlyList<CategoryBlueprint>? Categories,
        IReadOnlyList<BrandBlueprint>? Brands,
        IReadOnlyList<ProductBlueprint>? Products,
        IReadOnlyList<ProductBlueprint>? SampleProducts);

    private sealed record CategoryBlueprint(
        string? Name,
        string? Slug,
        string? ParentSlug,
        int? SortOrder);

    private sealed record BrandBlueprint(
        string? Name,
        string? Slug,
        string? LogoUrl,
        int? SortOrder);

    private sealed record ProductBlueprint(
        string? Title,
        string? Slug,
        string? Sku,
        string? Description,
        string? CategorySlug,
        decimal Price,
        decimal? CompareAtPrice,
        string? Currency,
        int StockQuantity,
        IReadOnlyList<string>? ImageUrls);
}
