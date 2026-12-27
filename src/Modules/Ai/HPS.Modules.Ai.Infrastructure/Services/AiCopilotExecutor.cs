using System.Text;
using System.Text.Json;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Application.Contracts;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Domain.Enums;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Domain.Enums;

namespace HPS.Modules.Ai.Infrastructure.Services;

internal sealed class AiCopilotExecutor(ISender sender) : IAiCopilotExecutor
{
    public async Task<Result<ExecuteCopilotActionResponse>> ExecuteAsync(
        Guid tenantId,
        string actionType,
        JsonElement payload,
        CancellationToken cancellationToken = default)
    {
        var normalized = actionType.Trim().ToLowerInvariant();
        return normalized switch
        {
            "create_coupon" => await ExecuteCreateCouponAsync(tenantId, payload, cancellationToken),
            "create_campaign" => await ExecuteCreateCampaignAsync(tenantId, payload, cancellationToken),
            "create_category" => await ExecuteCreateCategoryAsync(tenantId, payload, cancellationToken),
            "create_brand" => await ExecuteCreateBrandAsync(tenantId, payload, cancellationToken),
            "create_product" => await ExecuteCreateProductAsync(tenantId, payload, cancellationToken),
            "update_product_stock_price" => await ExecuteUpdateProductStockPriceAsync(tenantId, payload, cancellationToken),
            "publish_draft_products" => await ExecutePublishDraftProductsAsync(tenantId, payload, cancellationToken),
            "toggle_coupon" => await ExecuteToggleCouponAsync(tenantId, payload, cancellationToken),
            "toggle_campaign" => await ExecuteToggleCampaignAsync(tenantId, payload, cancellationToken),
            _ => Result.Failure<ExecuteCopilotActionResponse>(
                Error.Validation("Ai.UnsupportedCopilotAction", $"Action type '{actionType}' is not supported."))
        };
    }

    private async Task<Result<ExecuteCopilotActionResponse>> ExecuteCreateCouponAsync(
        Guid tenantId,
        JsonElement payload,
        CancellationToken cancellationToken)
    {
        var code = GetString(payload, "code")?.Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(code))
        {
            code = $"PROMO{DateTime.UtcNow:MMdd}";
        }

        var discountType = ParseDiscountType(GetString(payload, "discountType"));
        var discountValue = GetDecimal(payload, "discountValue") ?? 10m;
        var minOrderAmount = GetDecimal(payload, "minOrderAmount");
        var maxUsageCount = GetInt(payload, "maxUsageCount");
        var expiresInDays = GetInt(payload, "expiresInDays");
        DateTime? expiresAtUtc = expiresInDays is > 0 ? DateTime.UtcNow.AddDays(expiresInDays.Value) : null;

        var result = await sender.SendAsync(
            new CreateCouponCommand(
                tenantId,
                code,
                discountType,
                Math.Max(1m, discountValue),
                minOrderAmount,
                maxUsageCount,
                expiresAtUtc,
                IsActive: true),
            cancellationToken);

        if (result.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(result.Error);
        }

        return Result.Success(new ExecuteCopilotActionResponse(
            true,
            "create_coupon",
            result.Value.Id.ToString(),
            $"Coupon '{result.Value.Code}' created."));
    }

    private async Task<Result<ExecuteCopilotActionResponse>> ExecuteCreateCampaignAsync(
        Guid tenantId,
        JsonElement payload,
        CancellationToken cancellationToken)
    {
        var name = GetString(payload, "name") ?? "New Campaign";
        var description = GetString(payload, "description");
        var badgeText = GetString(payload, "badgeText");
        var discountType = ParseDiscountType(GetString(payload, "discountType"));
        var discountValue = GetDecimal(payload, "discountValue") ?? 15m;
        var minOrderAmount = GetDecimal(payload, "minOrderAmount");
        var durationDays = Math.Clamp(GetInt(payload, "durationDays") ?? 7, 1, 365);
        var isFlashSale = GetBool(payload, "isFlashSale") ?? false;
        var startsAtUtc = DateTime.UtcNow;
        var endsAtUtc = startsAtUtc.AddDays(durationDays);

        var result = await sender.SendAsync(
            new CreateCampaignCommand(
                tenantId,
                name,
                description,
                badgeText,
                discountType,
                Math.Max(1m, discountValue),
                minOrderAmount,
                startsAtUtc,
                endsAtUtc,
                isFlashSale,
                IsActive: true,
                Priority: 10),
            cancellationToken);

        if (result.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(result.Error);
        }

        return Result.Success(new ExecuteCopilotActionResponse(
            true,
            "create_campaign",
            result.Value.Id.ToString(),
            $"Campaign '{result.Value.Name}' created."));
    }

    private async Task<Result<ExecuteCopilotActionResponse>> ExecuteCreateCategoryAsync(
        Guid tenantId,
        JsonElement payload,
        CancellationToken cancellationToken)
    {
        var displayName = GetString(payload, "displayName") ?? GetString(payload, "name") ?? "New Category";
        var slug = NormalizeSlug(GetString(payload, "slug") ?? displayName);

        var result = await sender.SendAsync(
            new CreateCategoryCommand(tenantId, null, slug, displayName, 0, true),
            cancellationToken);

        if (result.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(result.Error);
        }

        return Result.Success(new ExecuteCopilotActionResponse(
            true,
            "create_category",
            result.Value.Id.ToString(),
            $"Category '{result.Value.DisplayName}' created."));
    }

    private async Task<Result<ExecuteCopilotActionResponse>> ExecuteCreateBrandAsync(
        Guid tenantId,
        JsonElement payload,
        CancellationToken cancellationToken)
    {
        var name = GetString(payload, "name") ?? "New Brand";
        var slug = NormalizeSlug(GetString(payload, "slug") ?? name);

        var result = await sender.SendAsync(
            new CreateBrandCommand(tenantId, name, slug, null, 0, true),
            cancellationToken);

        if (result.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(result.Error);
        }

        return Result.Success(new ExecuteCopilotActionResponse(
            true,
            "create_brand",
            result.Value.Id.ToString(),
            $"Brand '{result.Value.Name}' created."));
    }

    private async Task<Result<ExecuteCopilotActionResponse>> ExecuteCreateProductAsync(
        Guid tenantId,
        JsonElement payload,
        CancellationToken cancellationToken)
    {
        var categoriesResult = await sender.SendAsync(new GetCategoriesQuery(tenantId), cancellationToken);
        Guid categoryId;

        if (categoriesResult.IsSuccess && categoriesResult.Value.Count > 0)
        {
            categoryId = categoriesResult.Value[0].Id;
        }
        else
        {
            var createdCategory = await sender.SendAsync(
                new CreateCategoryCommand(tenantId, null, $"general-{Guid.NewGuid():N}"[..13], "General", 0, true),
                cancellationToken);

            if (createdCategory.IsFailure)
            {
                return Result.Failure<ExecuteCopilotActionResponse>(createdCategory.Error);
            }

            categoryId = createdCategory.Value.Id;
        }

        var title = GetString(payload, "title") ?? "New Product";
        var slug = NormalizeSlug(GetString(payload, "slug") ?? title);
        var sku = GetString(payload, "sku") ?? $"SKU-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";
        var price = Math.Max(0.01m, GetDecimal(payload, "price") ?? 10m);
        var stock = Math.Max(0, GetInt(payload, "stockQuantity") ?? 10);
        var description = GetString(payload, "description");
        var currency = GetString(payload, "currency") ?? "AZN";

        var result = await sender.SendAsync(
            new CreateProductCommand(
                tenantId,
                categoryId,
                sku,
                title,
                slug,
                description,
                price,
                currency,
                stock,
                null,
                [],
                ProductStatus.Draft,
                null),
            cancellationToken);

        if (result.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(result.Error);
        }

        return Result.Success(new ExecuteCopilotActionResponse(
            true,
            "create_product",
            result.Value.Id.ToString(),
            $"Product '{result.Value.Title}' created as Draft."));
    }

    private async Task<Result<ExecuteCopilotActionResponse>> ExecuteUpdateProductStockPriceAsync(
        Guid tenantId,
        JsonElement payload,
        CancellationToken cancellationToken)
    {
        var sku = GetString(payload, "sku")?.Trim();
        var title = (GetString(payload, "productTitle") ?? GetString(payload, "title"))?.Trim();
        var newPrice = GetDecimal(payload, "price");
        var newStock = GetInt(payload, "stockQuantity");

        var searchTerm = !string.IsNullOrWhiteSpace(sku) ? sku : title;
        if (string.IsNullOrWhiteSpace(searchTerm))
        {
            return Result.Failure<ExecuteCopilotActionResponse>(
                Error.Validation("Ai.ProductIdentifierRequired", "Product SKU or title is required."));
        }

        if (!newPrice.HasValue && !newStock.HasValue)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(
                Error.Validation("Ai.ProductUpdateRequired", "Provide a new price or stock quantity."));
        }

        var searchResult = await sender.SendAsync(
            new GetProductsQuery(tenantId, Search: searchTerm, Page: 1, PageSize: 20),
            cancellationToken);

        if (searchResult.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(searchResult.Error);
        }

        var target = searchResult.Value.Items.FirstOrDefault(p =>
            (!string.IsNullOrWhiteSpace(sku) && string.Equals(p.Sku, sku, StringComparison.OrdinalIgnoreCase)) ||
            (!string.IsNullOrWhiteSpace(title) && p.Title.Contains(title, StringComparison.OrdinalIgnoreCase)))
            ?? searchResult.Value.Items.FirstOrDefault();

        if (target is null)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(
                Error.NotFound("Ai.ProductNotFound", $"Product '{searchTerm}' was not found."));
        }

        var finalPrice = newPrice is > 0m ? Math.Round(newPrice.Value, 2, MidpointRounding.AwayFromZero) : target.Price;
        var finalStock = newStock is >= 0 ? newStock.Value : target.StockQuantity;

        var attrInputs = target.Attributes.Select(a =>
        {
            object? rawValue = a.DataType switch
            {
                CatalogAttributeDataType.Range => a.ValueNumber,
                CatalogAttributeDataType.Boolean => a.ValueBoolean,
                CatalogAttributeDataType.MultiSelect => a.ValueArray,
                _ => a.ValueText
            };
            return new ProductAttributeInput(a.Key, JsonSerializer.SerializeToElement(rawValue));
        }).ToList();

        var updateResult = await sender.SendAsync(
            new UpdateProductCommand(
                tenantId,
                target.Id,
                target.CategoryId,
                target.Sku,
                target.Title,
                target.Slug,
                target.Description,
                finalPrice,
                target.Currency,
                finalStock,
                target.ImageUrls,
                attrInputs,
                target.CompareAtPrice),
            cancellationToken);

        if (updateResult.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(updateResult.Error);
        }

        return Result.Success(new ExecuteCopilotActionResponse(
            true,
            "update_product_stock_price",
            target.Id.ToString(),
            $"Updated '{target.Title}': price={finalPrice:0.00} {target.Currency}, stock={finalStock}."));
    }

    private async Task<Result<ExecuteCopilotActionResponse>> ExecutePublishDraftProductsAsync(
        Guid tenantId,
        JsonElement payload,
        CancellationToken cancellationToken)
    {
        var maxCount = Math.Clamp(GetInt(payload, "maxCount") ?? 50, 1, 100);
        var draftsResult = await sender.SendAsync(
            new GetProductsQuery(tenantId, Status: ProductStatus.Draft, Page: 1, PageSize: maxCount),
            cancellationToken);

        if (draftsResult.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(draftsResult.Error);
        }

        var publishedCount = 0;
        foreach (var product in draftsResult.Value.Items)
        {
            var changeResult = await sender.SendAsync(
                new ChangeProductStatusCommand(tenantId, product.Id, ProductStatus.Active),
                cancellationToken);
            if (changeResult.IsSuccess)
            {
                publishedCount++;
            }
        }

        return Result.Success(new ExecuteCopilotActionResponse(
            true,
            "publish_draft_products",
            null,
            $"Published {publishedCount} draft product(s)."));
    }

    private async Task<Result<ExecuteCopilotActionResponse>> ExecuteToggleCouponAsync(
        Guid tenantId,
        JsonElement payload,
        CancellationToken cancellationToken)
    {
        var code = GetString(payload, "code")?.Trim();
        var isActive = GetBool(payload, "isActive") ?? false;
        if (string.IsNullOrWhiteSpace(code))
        {
            return Result.Failure<ExecuteCopilotActionResponse>(
                Error.Validation("Ai.CouponCodeRequired", "Coupon code is required."));
        }

        var listResult = await sender.SendAsync(new GetTenantCouponsQuery(tenantId), cancellationToken);
        if (listResult.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(listResult.Error);
        }

        var coupon = listResult.Value.FirstOrDefault(c =>
            string.Equals(c.Code, code, StringComparison.OrdinalIgnoreCase));

        if (coupon is null)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(
                Error.NotFound("Ai.CouponNotFound", $"Coupon '{code}' was not found."));
        }

        var toggleResult = await sender.SendAsync(
            new SetCouponActiveCommand(tenantId, coupon.Id, isActive),
            cancellationToken);

        if (toggleResult.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(toggleResult.Error);
        }

        return Result.Success(new ExecuteCopilotActionResponse(
            true,
            "toggle_coupon",
            coupon.Id.ToString(),
            $"Coupon '{coupon.Code}' {(isActive ? "activated" : "paused")}."));
    }

    private async Task<Result<ExecuteCopilotActionResponse>> ExecuteToggleCampaignAsync(
        Guid tenantId,
        JsonElement payload,
        CancellationToken cancellationToken)
    {
        var name = GetString(payload, "name")?.Trim();
        var isActive = GetBool(payload, "isActive") ?? false;
        if (string.IsNullOrWhiteSpace(name))
        {
            return Result.Failure<ExecuteCopilotActionResponse>(
                Error.Validation("Ai.CampaignNameRequired", "Campaign name is required."));
        }

        var listResult = await sender.SendAsync(new GetTenantCampaignsQuery(tenantId), cancellationToken);
        if (listResult.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(listResult.Error);
        }

        var campaign = listResult.Value.FirstOrDefault(c =>
            c.Name.Contains(name, StringComparison.OrdinalIgnoreCase));

        if (campaign is null)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(
                Error.NotFound("Ai.CampaignNotFound", $"Campaign '{name}' was not found."));
        }

        var toggleResult = await sender.SendAsync(
            new SetCampaignActiveCommand(tenantId, campaign.Id, isActive),
            cancellationToken);

        if (toggleResult.IsFailure)
        {
            return Result.Failure<ExecuteCopilotActionResponse>(toggleResult.Error);
        }

        return Result.Success(new ExecuteCopilotActionResponse(
            true,
            "toggle_campaign",
            campaign.Id.ToString(),
            $"Campaign '{campaign.Name}' {(isActive ? "activated" : "paused")}."));
    }

    private static CouponDiscountType ParseDiscountType(string? raw) =>
        string.Equals(raw?.Trim(), "FixedAmount", StringComparison.OrdinalIgnoreCase)
            ? CouponDiscountType.FixedAmount
            : CouponDiscountType.Percentage;

    private static string NormalizeSlug(string raw)
    {
        var sb = new StringBuilder(raw.Length);
        var prevDash = false;
        foreach (var ch in raw.Trim().ToLowerInvariant())
        {
            if (char.IsAsciiLetterOrDigit(ch))
            {
                sb.Append(ch);
                prevDash = false;
            }
            else if (!prevDash && sb.Length > 0)
            {
                sb.Append('-');
                prevDash = true;
            }
        }

        var result = sb.ToString().Trim('-');
        return string.IsNullOrEmpty(result) ? $"item-{Guid.NewGuid():N}"[..10] : result;
    }

    private static string? GetString(JsonElement payload, string key)
    {
        if (payload.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        foreach (var prop in payload.EnumerateObject())
        {
            if (string.Equals(prop.Name, key, StringComparison.OrdinalIgnoreCase))
            {
                return prop.Value.ValueKind == JsonValueKind.String ? prop.Value.GetString() : prop.Value.ToString();
            }
        }

        return null;
    }

    private static decimal? GetDecimal(JsonElement payload, string key)
    {
        if (payload.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        foreach (var prop in payload.EnumerateObject())
        {
            if (string.Equals(prop.Name, key, StringComparison.OrdinalIgnoreCase))
            {
                if (prop.Value.ValueKind == JsonValueKind.Number && prop.Value.TryGetDecimal(out var dec))
                {
                    return dec;
                }

                if (prop.Value.ValueKind == JsonValueKind.String &&
                    decimal.TryParse(prop.Value.GetString(), out var parsed))
                {
                    return parsed;
                }
            }
        }

        return null;
    }

    private static int? GetInt(JsonElement payload, string key)
    {
        var dec = GetDecimal(payload, key);
        return dec.HasValue ? (int)Math.Round(dec.Value) : null;
    }

    private static bool? GetBool(JsonElement payload, string key)
    {
        if (payload.ValueKind != JsonValueKind.Object)
        {
            return null;
        }

        foreach (var prop in payload.EnumerateObject())
        {
            if (string.Equals(prop.Name, key, StringComparison.OrdinalIgnoreCase))
            {
                if (prop.Value.ValueKind is JsonValueKind.True or JsonValueKind.False)
                {
                    return prop.Value.GetBoolean();
                }
            }
        }

        return null;
    }
}
