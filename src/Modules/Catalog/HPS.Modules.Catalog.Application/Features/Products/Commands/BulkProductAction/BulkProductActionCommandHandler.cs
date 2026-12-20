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
using HPS.Modules.Catalog.Domain.Errors;

namespace HPS.Modules.Catalog.Application.Features.Products.Commands.BulkProductAction;

public sealed class BulkProductActionCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICategoryRepository categoryRepository,
    IProductRepository productRepository,
    ITenantAuditLogger auditLogger,
    ICatalogUnitOfWork unitOfWork,
    ICacheService cacheService)
    : ICommandHandler<BulkProductActionCommand, BulkProductActionResponse>
{
    private const decimal MaxDecimalPrice = 9_999_999_999_999_999.99m;
    private const string AuditActionBulkUpdated = "product.bulk_updated";
    private const string AuditEntityProduct = "Product";

    public async Task<Result<BulkProductActionResponse>> HandleAsync(
        BulkProductActionCommand command,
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

        var normalizedAction = command.Action.Trim();

        if (string.Equals(normalizedAction, ProductBulkActions.SetCategory, StringComparison.OrdinalIgnoreCase))
        {
            var category = await categoryRepository.GetByIdAsNoTrackingAsync(
                command.CategoryId!.Value,
                cancellationToken);
            if (category is null || category.TenantId != command.TenantId)
            {
                return CatalogErrors.CategoryNotFound;
            }
        }

        var distinctProductIds = command.ProductIds
            .Distinct()
            .ToArray();

        var products = await productRepository.GetByIdsForTenantAsync(
            command.TenantId,
            distinctProductIds,
            cancellationToken);

        var updatedIds = new List<Guid>(products.Count);
        foreach (var product in products)
        {
            var mutationResult = ApplyMutation(product, normalizedAction, command);
            if (mutationResult.IsFailure)
            {
                return mutationResult.Error;
            }

            updatedIds.Add(product.Id);
        }

        if (updatedIds.Count > 0)
        {
            await unitOfWork.SaveChangesAsync(cancellationToken);
            await cacheService.BumpNamespaceVersionAsync(CacheKeys.CatalogNamespace(command.TenantId), cancellationToken);
        }

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                command.TenantId,
                actorUserId,
                AuditActionBulkUpdated,
                AuditEntityProduct,
                null,
                $"Action={normalizedAction}, UpdatedCount={updatedIds.Count}",
                cancellationToken);
        }

        return new BulkProductActionResponse(updatedIds.Count, updatedIds);
    }

    private static Result ApplyMutation(
        Product product,
        string action,
        BulkProductActionCommand command)
    {
        if (string.Equals(action, ProductBulkActions.SetStatus, StringComparison.OrdinalIgnoreCase))
        {
            product.SetStatus(command.Status!.Value);
            return Result.Success();
        }

        if (string.Equals(action, ProductBulkActions.AdjustPricePercent, StringComparison.OrdinalIgnoreCase))
        {
            var multiplier = 1m + (command.Percent!.Value / 100m);
            var roundedPrice = Math.Round(product.Price * multiplier, 2, MidpointRounding.AwayFromZero);
            if (roundedPrice > MaxDecimalPrice)
            {
                return Error.Validation(
                    "Catalog.BulkPriceOverflow",
                    $"Adjusted price for product '{product.Sku}' exceeds the maximum allowed price of {MaxDecimalPrice}.");
            }

            var clampedPrice = Math.Max(ProductBulkActions.MinClampedPrice, roundedPrice);
            product.SetPrice(clampedPrice);
            return Result.Success();
        }

        if (string.Equals(action, ProductBulkActions.SetCategory, StringComparison.OrdinalIgnoreCase))
        {
            product.SetCategory(command.CategoryId!.Value);
            return Result.Success();
        }

        if (string.Equals(action, ProductBulkActions.SetStock, StringComparison.OrdinalIgnoreCase))
        {
            product.SetStockQuantity(command.StockQuantity!.Value);
            return Result.Success();
        }

        if (string.Equals(action, ProductBulkActions.AdjustStockDelta, StringComparison.OrdinalIgnoreCase))
        {
            var adjustedStock = (long)product.StockQuantity + command.StockDelta!.Value;
            var clampedStock = (int)Math.Clamp(adjustedStock, 0L, int.MaxValue);
            product.SetStockQuantity(clampedStock);
        }

        return Result.Success();
    }
}
